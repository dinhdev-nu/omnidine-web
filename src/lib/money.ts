// BE rates have six decimal places. Round each charge half-up in VND.
export function charge(base: bigint, rate: number) {
  const units = BigInt(Math.round(rate * 1_000_000))
  return (base * units + 500_000n) / 1_000_000n
}
