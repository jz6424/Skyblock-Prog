import { gunzipSync } from "node:zlib";

/**
 * Minimal reader for the big-endian NBT that Hypixel uses for inventories.
 * Each inventory arrives as base64 of a gzipped NBT compound.
 */
export type NbtValue = number | bigint | string | NbtValue[] | { [key: string]: NbtValue } | Uint8Array;

class Reader {
  private offset = 0;
  private readonly buf: Buffer;
  constructor(buf: Buffer) {
    this.buf = buf;
  }

  private take(size: number): number {
    const at = this.offset;
    if (at + size > this.buf.length) throw new RangeError("NBT data ended early");
    this.offset += size;
    return at;
  }

  byte = () => this.buf.readInt8(this.take(1));
  short = () => this.buf.readInt16BE(this.take(2));
  int = () => this.buf.readInt32BE(this.take(4));

  string(): string {
    const length = this.buf.readUInt16BE(this.take(2));
    const at = this.take(length);
    return this.buf.toString("utf8", at, at + length);
  }

  /** Lengths come from the data, so reject anything that can't fit. */
  private length(unit: number): number {
    const count = this.int();
    if (count < 0 || count * unit > this.buf.length - this.offset) throw new RangeError("Bad NBT length");
    return count;
  }

  value(type: number, depth: number): NbtValue {
    if (depth > 64) throw new RangeError("NBT nested too deeply");
    switch (type) {
      case 1:
        return this.byte();
      case 2:
        return this.short();
      case 3:
        return this.int();
      case 4:
        return this.buf.readBigInt64BE(this.take(8));
      case 5:
        return this.buf.readFloatBE(this.take(4));
      case 6:
        return this.buf.readDoubleBE(this.take(8));
      case 7: {
        const count = this.length(1);
        const at = this.take(count);
        return new Uint8Array(this.buf.subarray(at, at + count));
      }
      case 8:
        return this.string();
      case 9: {
        const itemType = this.byte();
        const count = this.length(itemType === 0 ? 0 : 1);
        const items: NbtValue[] = [];
        for (let i = 0; i < count; i++) items.push(this.value(itemType, depth + 1));
        return items;
      }
      case 10: {
        const compound: { [key: string]: NbtValue } = {};
        for (;;) {
          const childType = this.byte();
          if (childType === 0) return compound;
          const name = this.string();
          compound[name] = this.value(childType, depth + 1);
        }
      }
      case 11: {
        const count = this.length(4);
        return Array.from({ length: count }, () => this.int());
      }
      case 12: {
        const count = this.length(8);
        return Array.from({ length: count }, () => this.buf.readBigInt64BE(this.take(8)));
      }
      default:
        throw new RangeError(`Unknown NBT tag ${type}`);
    }
  }

  root(): { [key: string]: NbtValue } {
    if (this.byte() !== 10) throw new RangeError("NBT root is not a compound");
    this.string();
    return this.value(10, 0) as { [key: string]: NbtValue };
  }
}

const MAX_INFLATED = 16 * 1024 * 1024;

/** Decode one base64 inventory blob into its list of item compounds. */
export function decodeInventory(base64: string): { [key: string]: NbtValue }[] {
  const raw = gunzipSync(Buffer.from(base64, "base64"), { maxOutputLength: MAX_INFLATED });
  const items = new Reader(raw).root().i;
  if (!Array.isArray(items)) return [];
  return items.filter(
    (item): item is { [key: string]: NbtValue } =>
      typeof item === "object" && item !== null && !Array.isArray(item) && !(item instanceof Uint8Array),
  );
}
