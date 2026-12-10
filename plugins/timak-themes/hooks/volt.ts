// Timak Volt's still scene: the deep violet ground and a few soft neon blobs resting in the corners.
// The live blobs are drawn over it by volt-shader.ts on the GPU. This picture is what shows where the
// shader doesn't play (no GPU, an older build), and it keeps the middle dark for the conversation.

const W = 1600
const H = 1000

const BLOBS: [number, number, number, string][] = [
  [180, 160, 230, '#ff2e88'],
  [1440, 140, 200, '#00e5ff'],
  [1480, 860, 260, '#c6ff3d'],
  [140, 880, 210, '#7a3cff'],
  [820, 1020, 170, '#ffb000'],
]

export const VOLT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
${BLOBS.map(([, , , c], i) => `<radialGradient id="b${i}"><stop offset="0" stop-color="${c}" stop-opacity="0.4"/><stop offset="0.55" stop-color="${c}" stop-opacity="0.12"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('\n')}
<radialGradient id="mid" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#0d0618" stop-opacity="0.9"/><stop offset="1" stop-color="#0d0618" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="#0d0618"/>
${BLOBS.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="url(#b${i})"/>`).join('\n')}
<ellipse cx="800" cy="520" rx="560" ry="460" fill="url(#mid)"/>
</svg>`
