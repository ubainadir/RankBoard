import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "submit", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "category", type: "string" }, { name: "score", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getTop", type: "function", stateMutability: "view", inputs: [{ name: "category", type: "string" }, { name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "player", type: "address" }, { name: "name", type: "string" }, { name: "category", type: "string" }, { name: "score", type: "uint256" }, { name: "submittedAt", type: "uint256" }] }] },
  { name: "getCategories", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "string[]" }] },
  { name: "bestScore", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }, { name: "", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalEntries", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#f97316";
const DEFAULT_CATS = ["🎮 Gaming", "🏃 Speed", "🧠 Trivia", "⚡ Power", "🎯 Accuracy"];
const MEDAL = ["🥇", "🥈", "🥉"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"board" | "submit">("board");
  const [selectedCat, setSelectedCat] = useState("");
  const [submitName, setSubmitName] = useState("");
  const [submitCat, setSubmitCat] = useState("");
  const [submitScore, setSubmitScore] = useState("");
  const [newCat, setNewCat] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalEntries" });
  const { data: categories, refetch: refetchCats } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCategories" });
  const { data: topEntries, refetch: refetchTop } = useReadContract({ address: ADDR, abi: ABI, functionName: "getTop", args: selectedCat ? [selectedCat, BigInt(20)] : undefined, query: { enabled: !!selectedCat } });
  const { data: myBest } = useReadContract({ address: ADDR, abi: ABI, functionName: "bestScore", args: address && submitCat ? [address, submitCat] : undefined, query: { enabled: !!address && !!submitCat } });

  useEffect(() => { if (isSuccess) { refetch(); refetchCats(); refetchTop(); setSubmitName(""); setSubmitScore(""); setTxHash(undefined); setTab("board"); } }, [isSuccess]);
  useEffect(() => {
    const cats = (categories as string[]) ?? [];
    if (cats.length > 0 && !selectedCat) setSelectedCat(cats[0]);
  }, [categories]);

  const cats = (categories as string[]) ?? [];
  const entries = (topEntries as any[]) ?? [];
  const finalCat = newCat || submitCat;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🏆 RankBoard</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} entries • {cats.length} categories</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["board", "submit"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "board" ? "🏆 Leaderboard" : "📊 Submit Score"}
            </button>
          ))}
        </div>

        {tab === "board" && (
          <div>
            {/* Category selector */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              {(cats.length > 0 ? cats : DEFAULT_CATS).map(c => (
                <button key={c} onClick={() => setSelectedCat(c)} style={{ padding: "6px 12px", background: selectedCat === c ? ACCENT : "#1e293b", color: selectedCat === c ? "#fff" : "#94a3b8", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>{c}</button>
              ))}
            </div>
            {/* Rankings */}
            {entries.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No entries for this category yet.</div> : (
              entries.map((e: any, i: number) => (
                <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 8, borderLeft: `3px solid ${i === 0 ? "#fbbf24" : i === 1 ? "#94a3b8" : i === 2 ? "#f97316" : "#334155"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 22 }}>{MEDAL[i] ?? `#${i + 1}`}</span>
                      <div>
                        <div style={{ color: "#e2e8f0", fontSize: 14, fontWeight: 700 }}>{e.name}</div>
                        <div style={{ color: "#64748b", fontSize: 11 }}>{shortAddr(e.player)} • {formatDistanceToNow(Number(e.submittedAt))}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: ACCENT, fontWeight: 700, fontSize: 22 }}>{e.score.toString()}</div>
                      <div style={{ color: "#64748b", fontSize: 11 }}>pts</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "submit" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={submitName} onChange={e => setSubmitName(e.target.value)} placeholder="Your name / handle..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>Choose or create category</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                    {cats.map(c => (
                      <button key={c} onClick={() => { setSubmitCat(c); setNewCat(""); }} style={{ padding: "4px 10px", background: submitCat === c && !newCat ? ACCENT : "#0f172a", color: submitCat === c && !newCat ? "#fff" : "#94a3b8", border: `1px solid ${submitCat === c && !newCat ? ACCENT : "#334155"}`, borderRadius: 6, cursor: "pointer", fontSize: 11 }}>{c}</button>
                    ))}
                  </div>
                  <input value={newCat} onChange={e => { setNewCat(e.target.value); setSubmitCat(""); }} placeholder="Or type new category name..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "7px 10px", color: "#e2e8f0", fontSize: 12, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Your Score {myBest ? `(Best: ${myBest.toString()})` : ""}</div>
                  <input value={submitScore} onChange={e => setSubmitScore(e.target.value)} type="number" min={0} placeholder="Enter score..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "submit", args: [submitName, finalCat, BigInt(submitScore || "0")] }, { onSuccess: h => setTxHash(h) })} disabled={!submitName || !finalCat || !submitScore || isPending} style={{ width: "100%", padding: 12, background: submitName && finalCat && submitScore ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: submitName && finalCat && submitScore ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Submitting..." : isSuccess ? "✅ Score Submitted!" : "📊 Submit Score"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
