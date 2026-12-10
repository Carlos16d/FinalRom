(function() {
	// src/engines/hasher.ts
	const CRC32_TABLES = (() => {
		const tables = /* @__PURE__ */ new Uint32Array(2048);
		for (let i = 0; i < 256; i++) {
			let c = i;
			for (let j = 0; j < 8; j++) c = (c & 1) !== 0 ? 0xedb88320 ^ c >>> 1 : c >>> 1;
			tables[i] = c >>> 0;
		}
		for (let t = 1; t < 8; t++) {
			const prevOff = (t - 1) * 256;
			const curOff = t * 256;
			for (let i = 0; i < 256; i++) {
				const p = tables[prevOff + i];
				tables[curOff + i] = (p >>> 8 ^ tables[p & 255]) >>> 0;
			}
		}
		return tables;
	})();
	var Crc32 = class {
		crc = 0xffffffff;
		update(bytes, start = 0, end = bytes.length) {
			let crc = this.crc >>> 0;
			const t = CRC32_TABLES;
			let i = start;
			const limit = end - 7;
			while (i < limit) {
				const lo = (bytes[i] | bytes[i + 1] << 8 | bytes[i + 2] << 16 | bytes[i + 3] << 24) ^ crc;
				const hi = bytes[i + 4] | bytes[i + 5] << 8 | bytes[i + 6] << 16 | bytes[i + 7] << 24;
				crc = (t[1792 + (lo & 255)] ^ t[1536 + (lo >>> 8 & 255)] ^ t[1280 + (lo >>> 16 & 255)] ^ t[1024 + (lo >>> 24 & 255)] ^ t[768 + (hi & 255)] ^ t[512 + (hi >>> 8 & 255)] ^ t[256 + (hi >>> 16 & 255)] ^ t[hi >>> 24 & 255]) >>> 0;
				i += 8;
			}
			while (i < end) crc = t[(crc ^ bytes[i++]) & 255] ^ crc >>> 8;
			this.crc = crc >>> 0;
		}
		get value() {
			return (this.crc ^ 0xffffffff) >>> 0;
		}
		get hex() {
			return this.value.toString(16).padStart(8, "0").toUpperCase();
		}
	};
	const MD5_K = /* @__PURE__ */ new Uint32Array(64);
	for (let i = 0; i < 64; i++) MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
	new Uint32Array([
		0x428a2f98,
		0x71374491,
		0xb5c0fbcf,
		0xe9b5dba5,
		961987163,
		0x59f111f1,
		0x923f82a4,
		0xab1c5ed5,
		0xd807aa98,
		310598401,
		607225278,
		0x550c7dc3,
		0x72be5d74,
		0x80deb1fe,
		0x9bdc06a7,
		0xc19bf174,
		0xe49b69c1,
		0xefbe4786,
		0xfc19dc6,
		604807628,
		770255983,
		0x4a7484aa,
		0x5cb0a9dc,
		0x76f988da,
		0x983e5152,
		0xa831c66d,
		0xb00327c8,
		0xbf597fc7,
		0xc6e00bf3,
		0xd5a79147,
		0x6ca6351,
		338241895,
		666307205,
		773529912,
		0x4d2c6dfc,
		0x53380d13,
		0x650a7354,
		0x766a0abb,
		0x81c2c92e,
		0x92722c85,
		0xa2bfe8a1,
		0xa81a664b,
		0xc24b8b70,
		0xc76c51a3,
		0xd192e819,
		0xd6990624,
		0xf40e3585,
		275423344,
		430227734,
		506948616,
		659060556,
		883997877,
		958139571,
		0x4ed8aa4a,
		0x5b9cca4f,
		0x682e6ff3,
		0x748f82ee,
		0x78a5636f,
		0x84c87814,
		0x8cc70208,
		0x90befffa,
		0xa4506ceb,
		0xbef9a3f7,
		0xc67178f2
	]);
	// src/engines/switchWorker.ts
	const keyCache = /* @__PURE__ */ new Map();
	function getCachedCtrKey(rawKey16) {
		let hex = "";
		for (let i = 0; i < 16; i++) hex += rawKey16[i].toString(16).padStart(2, "0");
		let p = keyCache.get(hex);
		if (!p) {
			const copy = /* @__PURE__ */ new Uint8Array(16);
			copy.set(rawKey16.subarray(0, 16));
			p = crypto.subtle.importKey("raw", copy.buffer, { name: "AES-CTR" }, false, ["decrypt"]);
			keyCache.set(hex, p);
		}
		return p;
	}
	function makeCtrIv(upperNonce8, ncaAbsOffset, generationOverride) {
		const ivBuf = /* @__PURE__ */ new ArrayBuffer(16);
		const iv = new Uint8Array(ivBuf);
		if (generationOverride !== void 0) {
			iv[0] = upperNonce8[7];
			iv[1] = upperNonce8[6];
			iv[2] = upperNonce8[5];
			iv[3] = upperNonce8[4];
			new DataView(ivBuf).setUint32(4, generationOverride, false);
		} else for (let i = 0; i < 8; i++) iv[i] = upperNonce8[7 - i];
		const blockIdx = BigInt(Math.floor(ncaAbsOffset / 16));
		new DataView(ivBuf).setBigUint64(8, blockIdx, false);
		return iv;
	}
	async function readAndDecrypt(file, ncaFileStart, rawKey16, upperNonce8, relInNca, length, generation) {
		if (length <= 0) return /* @__PURE__ */ new Uint8Array(0);
		if (!rawKey16) {
			const abs = ncaFileStart + relInNca;
			const buf = await file.slice(abs, abs + length).arrayBuffer();
			return new Uint8Array(buf);
		}
		const padFront = relInNca % 16;
		const alignedRel = relInNca - padFront;
		const abs = ncaFileStart + alignedRel;
		const totalRead = padFront + length;
		const [sliceBuf, ctrKey] = await Promise.all([file.slice(abs, abs + totalRead).arrayBuffer(), getCachedCtrKey(rawKey16)]);
		const iv = makeCtrIv(upperNonce8, alignedRel, generation);
		const decBuf = await crypto.subtle.decrypt({
			name: "AES-CTR",
			counter: iv,
			length: 128
		}, ctrKey, sliceBuf);
		if (padFront === 0 && decBuf.byteLength === length) return new Uint8Array(decBuf);
		return new Uint8Array(decBuf, padFront, length);
	}
	function writeLfhInto(dst, pos, nameBytes, size, crcVal, zip64) {
		const MAX_U32 = 0xffffffff;
		const extraLen = zip64 ? 20 : 0;
		const dv = new DataView(dst.buffer, dst.byteOffset + pos, 30 + nameBytes.length + extraLen);
		dv.setUint32(0, 67324752, true);
		dv.setUint16(4, zip64 ? 45 : 20, true);
		dv.setUint16(6, 2048, true);
		dv.setUint16(8, 0, true);
		dv.setUint32(14, crcVal >>> 0, true);
		dv.setUint32(18, zip64 ? MAX_U32 : size, true);
		dv.setUint32(22, zip64 ? MAX_U32 : size, true);
		dv.setUint16(26, nameBytes.length, true);
		dv.setUint16(28, extraLen, true);
		dst.set(nameBytes, pos + 30);
		if (zip64) {
			const ex = 30 + nameBytes.length;
			dv.setUint16(ex, 1, true);
			dv.setUint16(ex + 2, 16, true);
			dv.setBigUint64(ex + 4, BigInt(size), true);
			dv.setBigUint64(ex + 12, BigInt(size), true);
		}
		return pos + 30 + nameBytes.length + extraLen;
	}
	async function handleSlabJob(job) {
		const decSlab = await readAndDecrypt(job.file, job.ncaFileStart, job.rawKey16, job.upperNonce8, job.alignedRelInNca, job.readLength, job.generation);
		const outBuf = new ArrayBuffer(job.outByteSize);
		const out = new Uint8Array(outBuf);
		const crcEntries = new Array(job.entries.length);
		let cursor = 0;
		let bytesDone = 0;
		for (let i = 0; i < job.entries.length; i++) {
			const e = job.entries[i];
			const start = e.relInSlab;
			const end = start + e.size;
			const crc = new Crc32();
			if (e.size > 0) crc.update(decSlab, start, end);
			const crcVal = crc.value;
			crcEntries[i] = {
				entryIndex: e.entryIndex,
				crc32: crcVal
			};
			cursor = writeLfhInto(out, cursor, e.nameBytes, e.size, crcVal, e.zip64);
			if (e.size > 0) {
				out.set(decSlab.subarray(start, end), cursor);
				cursor += e.size;
				bytesDone += e.size;
			}
		}
		const msg = {
			kind: "slabResult",
			jobId: job.jobId,
			slotIdx: job.slotIdx,
			packedBuffer: outBuf,
			crcEntries,
			bytesDone
		};
		self.postMessage(msg, { transfer: [outBuf] });
	}
	async function handleFileStreamJob(job) {
		const CHUNK_SIZE = 8388608;
		const crc = new Crc32();
		const payloadBuffers = [];
		for (const seg of job.segments) {
			let pos = 0;
			while (pos < seg.length) {
				const take = Math.min(CHUNK_SIZE, seg.length - pos);
				const dec = await readAndDecrypt(seg.file, seg.ncaFileStart, seg.rawKey16, seg.upperNonce8, seg.relInNca + pos, take, seg.generation);
				crc.update(dec);
				if (dec.byteOffset === 0 && dec.byteLength === dec.buffer.byteLength) payloadBuffers.push(dec.buffer);
				else payloadBuffers.push(dec.slice().buffer);
				pos += take;
			}
		}
		const lfhSize = 30 + job.nameBytes.length + (job.zip64 ? 20 : 0);
		const lfhBuf = new ArrayBuffer(lfhSize);
		writeLfhInto(new Uint8Array(lfhBuf), 0, job.nameBytes, job.totalSize, crc.value, job.zip64);
		const buffers = [lfhBuf, ...payloadBuffers];
		const msg = {
			kind: "fileStreamResult",
			jobId: job.jobId,
			slotIdx: job.slotIdx,
			entryIndex: job.entryIndex,
			crc32: crc.value,
			buffers,
			bytesDone: job.totalSize
		};
		self.postMessage(msg, { transfer: buffers });
	}
	async function handleSha256Batch(job) {
		const { blockSize, totalBytes, buffer } = job;
		const blockCount = Math.ceil(totalBytes / blockSize);
		const src = new Uint8Array(buffer);
		const digestPromises = new Array(blockCount);
		for (let b = 0; b < blockCount; b++) {
			const start = b * blockSize;
			const end = Math.min(totalBytes, start + blockSize);
			if (end - start === blockSize) digestPromises[b] = crypto.subtle.digest("SHA-256", src.subarray(start, end));
			else {
				const padded = new Uint8Array(blockSize);
				padded.set(src.subarray(start, end));
				digestPromises[b] = crypto.subtle.digest("SHA-256", padded);
			}
		}
		const digests = await Promise.all(digestPromises);
		const outBuf = new ArrayBuffer(blockCount * 32);
		const out = new Uint8Array(outBuf);
		for (let b = 0; b < blockCount; b++) out.set(new Uint8Array(digests[b]), b * 32);
		const msg = {
			kind: "sha256Result",
			jobId: job.jobId,
			blockOffset: job.blockOffset,
			hashesBuffer: outBuf
		};
		self.postMessage(msg, { transfer: [outBuf] });
	}
	self.onmessage = async (ev) => {
		const job = ev.data;
		try {
			if (job.kind === "slab") await handleSlabJob(job);
			else if (job.kind === "fileStream") await handleFileStreamJob(job);
			else if (job.kind === "sha256Batch") await handleSha256Batch(job);
		} catch (err) {
			const msg = {
				kind: "error",
				jobId: job.jobId,
				message: err instanceof Error ? err.message : String(err)
			};
			self.postMessage(msg);
		}
	};
})();
