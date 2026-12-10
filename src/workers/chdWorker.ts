// Multi-core Web Worker for CHD v4 hunk deflate/CRC32 and v3/v4 ZLIB inflate
import { deflateSync, inflateSync } from 'fflate';
import { crc32Bytes } from '../engines/hasher';

type ChdWorkerRequest =
  | {
      id: number;
      op: 'compressBatch';
      hunkBytes: number;
      hunks: ArrayBuffer[];
    }
  | {
      id: number;
      op: 'decompressBatch';
      chunks: Array<{ buffer: ArrayBuffer; expectedLen: number }>;
    };

self.onmessage = (ev: MessageEvent<ChdWorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.op === 'compressBatch') {
      const payloads: ArrayBuffer[] = [];
      const crcs: number[] = [];
      const compressedFlags: boolean[] = [];
      const transfers: ArrayBuffer[] = [];

      for (const buf of msg.hunks) {
        const raw = new Uint8Array(buf);
        const crc = crc32Bytes(raw);
        // fflate deflateSync produces raw DEFLATE (no zlib header, matches CHDCOMPRESSION_ZLIB)
        const comp = deflateSync(raw, { level: 6 });
        if (comp.length < raw.length) {
          const outBuf = comp.buffer.slice(
            comp.byteOffset,
            comp.byteOffset + comp.byteLength,
          ) as ArrayBuffer;
          payloads.push(outBuf);
          transfers.push(outBuf);
          crcs.push(crc);
          compressedFlags.push(true);
        } else {
          payloads.push(buf);
          transfers.push(buf);
          crcs.push(crc);
          compressedFlags.push(false);
        }
      }

      (self as unknown as Worker).postMessage(
        { id: msg.id, ok: true, payloads, crcs, compressedFlags },
        transfers,
      );
      return;
    }

    if (msg.op === 'decompressBatch') {
      const outputs: ArrayBuffer[] = [];
      const transfers: ArrayBuffer[] = [];

      for (const item of msg.chunks) {
        const comp = new Uint8Array(item.buffer);
        const raw = inflateSync(comp, { out: new Uint8Array(item.expectedLen) });
        const outBuf = raw.buffer.slice(
          raw.byteOffset,
          raw.byteOffset + raw.byteLength,
        ) as ArrayBuffer;
        outputs.push(outBuf);
        transfers.push(outBuf);
      }

      (self as unknown as Worker).postMessage(
        { id: msg.id, ok: true, outputs },
        transfers,
      );
      return;
    }
  } catch (err) {
    (self as unknown as Worker).postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
