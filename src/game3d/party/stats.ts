// Never expose raw stats (ICE candidates can contain IPs or hostnames).
// Resolve the selected pair only. Unused relay candidates are not evidence
// that the stream actually traveled through TURN.
export type Metric = {
  type: string;
  selectedCandidatePairId?: string;
  selected?: boolean;
  nominated?: boolean;
  state?: string;
  localCandidateId?: string;
  remoteCandidateId?: string;
  candidateType?: string;
  currentRoundTripTime?: number;
  kind?: string;
  framesPerSecond?: number;
  framesDropped?: number;
};
export function streamSummary(report: ReadonlyMap<string, Metric>): string {
  const rows = [...report.values()];
  const transport = rows.find(r => r.type === "transport" && r.selectedCandidatePairId);
  const pair = transport?.selectedCandidatePairId
    ? report.get(transport.selectedCandidatePairId)
    : rows.find(r => r.type === "candidate-pair" && (r.selected || (r.nominated && r.state === "succeeded")));
  const types = [pair?.localCandidateId, pair?.remoteCandidateId]
    .map(id => id && report.get(id)?.candidateType);
  const parts: string[] = [];
  if (types.includes("relay")) parts.push("Relay");
  else if (types.every(t => t === "host" || t === "srflx" || t === "prflx")) parts.push("Direct");
  function add(value: number | undefined, unit: string, scale = 1) {
    if (typeof value === "number" && Number.isFinite(value) && value >= 0)
      parts.push(Math.round(value * scale) + " " + unit);
  }
  add(pair?.currentRoundTripTime, "ms RTT", 1000);
  const video = rows.find(r => r.kind === "video" && (r.type === "inbound-rtp" || r.type === "outbound-rtp"));
  add(video?.framesPerSecond, "fps");
  add(video?.framesDropped, "dropped");
  return parts.join(" · ") || "Stats unavailable";
}

export async function readStream(connection?: RTCPeerConnection) {
  if (!connection) return "Waiting for video";
  try {
    return streamSummary(await connection.getStats());
  } catch {
    return "Stats unavailable";
  }
}
