// Pont léger entre JavaScript et le module WebAssembly compilé depuis Blood (zéro import hôte).

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { ignoreBOM: true });

function decodeBloodTrap(exports) {
  if (!exports || typeof exports.__blood_last_trap_ptr !== 'function' || !exports.memory) {
    return null;
  }
  const ptr = exports.__blood_last_trap_ptr() >>> 0;
  const buf = exports.memory.buffer;
  if (!ptr || ptr + 16 > buf.byteLength) return null;
  const view = new DataView(buf, ptr, 16);
  const kind = view.getUint32(0, true);
  const exprId = view.getUint32(4, true);
  const fnWord = view.getUint32(8, true);
  const fnLen = view.getUint32(12, true);
  let fn = '';
  if (fnLen > 0 && fnWord + fnLen <= buf.byteLength) {
    fn = decoder.decode(new Uint8Array(buf, fnWord, fnLen));
  }
  return { kind, exprId, fnWord, fnLen, fn };
}

export async function createGameBridge(wasmUrl = './game.wasm') {
  let instantiated;
  try {
    const resp = await fetch(wasmUrl);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} lors du chargement de ${wasmUrl}`);
    if (WebAssembly.instantiateStreaming) {
      try {
        instantiated = await WebAssembly.instantiateStreaming(resp.clone(), {});
      } catch {
        const buf = await resp.arrayBuffer();
        instantiated = await WebAssembly.instantiate(buf, {});
      }
    } else {
      const buf = await resp.arrayBuffer();
      instantiated = await WebAssembly.instantiate(buf, {});
    }
  } catch (err) {
    throw new Error(`Impossible de charger Valbrume Wasm : ${err.message}`);
  }

  const { module, instance } = instantiated;
  const imports = WebAssembly.Module.imports(module);
  if (imports.length !== 0) {
    throw new Error(`Imports Wasm inattendus : ${imports.length}`);
  }

  const e = instance.exports;
  if (typeof e.__wasm_call_ctors === 'function') {
    e.__wasm_call_ctors();
  }

  const seed = BigInt((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff));
  const handle = e.game_new(seed);
  let dead = false;

  // Tampons réutilisables dans la mémoire linéaire Wasm (zéro allocation à 60 FPS).
  const RENDER_FLOATS = 48;
  const renderPtr = e.blood_alloc(RENDER_FLOATS * 4, 16) >>> 0;
  const renderOut = new Float32Array(RENDER_FLOATS);
  let inPtr = 0;
  let inCap = 0;
  let outPtr = 0;
  let outCap = 0;

  function ensureIn(len) {
    if (len <= inCap && inPtr) return inPtr;
    if (inPtr) e.blood_free(inPtr, inCap);
    inCap = Math.max(len, 256);
    inPtr = e.blood_alloc(inCap, 16) >>> 0;
    if (!inPtr) throw new Error('Allocation mémoire Wasm (input) échouée');
    return inPtr;
  }

  function ensureOut(len) {
    if (len <= outCap && outPtr) return outPtr;
    if (outPtr) e.blood_free(outPtr, outCap);
    outCap = Math.max(len, 4096);
    outPtr = e.blood_alloc(outCap, 16) >>> 0;
    if (!outPtr) throw new Error('Allocation mémoire Wasm (output) échouée');
    return outPtr;
  }

  function guard(fn) {
    if (dead) throw new Error('Instance Wasm arrêtée après une erreur.');
    try {
      return fn();
    } catch (err) {
      if (err instanceof WebAssembly.RuntimeError) {
        dead = true;
        const trap = decodeBloodTrap(e);
        if (trap) {
          throw new Error(`Erreur Blood Wasm (kind=${trap.kind}, expr=${trap.exprId}${trap.fn ? ` dans ${trap.fn}` : ''})`);
        }
      }
      throw err;
    }
  }

  function readJson(prepareFn, copyFn) {
    return guard(() => {
      const len = prepareFn(handle) >>> 0;
      if (!len) return null;
      const ptr = ensureOut(len);
      const copied = copyFn(handle, ptr, len) >>> 0;
      const bytes = new Uint8Array(e.memory.buffer, ptr, copied);
      return decoder.decode(bytes);
    });
  }

  return {
    tick(dtMs) {
      return guard(() => e.game_tick(handle, Math.max(0, Math.min(250, Math.round(dtMs)))) >>> 0);
    },

    simulateOffline(elapsedSecs) {
      return guard(() => e.game_offline(handle, BigInt(Math.max(0, Math.floor(elapsedSecs)))) >>> 0);
    },

    command(cmdObj) {
      return guard(() => {
        const bytes = encoder.encode(JSON.stringify(cmdObj));
        const ptr = ensureIn(bytes.length);
        new Uint8Array(e.memory.buffer, ptr, bytes.length).set(bytes);
        return (e.game_command(handle, ptr, bytes.length) >>> 0) === 1;
      });
    },

    loadSave(jsonStr) {
      return guard(() => {
        const bytes = encoder.encode(jsonStr);
        const ptr = ensureIn(bytes.length);
        new Uint8Array(e.memory.buffer, ptr, bytes.length).set(bytes);
        return (e.game_load_save(handle, ptr, bytes.length) >>> 0) === 1;
      });
    },

    getRenderState() {
      return guard(() => {
        const n = e.game_render_state(handle, renderPtr, RENDER_FLOATS) >>> 0;
        if (n > 0) {
          renderOut.set(new Float32Array(e.memory.buffer, renderPtr, Math.min(n, RENDER_FLOATS)));
        }
        return renderOut;
      });
    },

    getSnapshot() {
      const raw = readJson(e.game_snapshot_prepare, e.game_snapshot_copy);
      return raw ? JSON.parse(raw) : null;
    },

    getSaveString() {
      return readJson(e.game_save_prepare, e.game_save_copy) || '';
    },

    drainEvents() {
      const raw = readJson(e.game_events_prepare, e.game_events_copy);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    },

    destroy() {
      if (dead) return;
      dead = true;
      if (inPtr) e.blood_free(inPtr, inCap);
      if (outPtr) e.blood_free(outPtr, outCap);
      if (renderPtr) e.blood_free(renderPtr, RENDER_FLOATS * 4);
      e.game_drop(handle);
    },
  };
}
