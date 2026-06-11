"use client";
import { useEffect, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther, formatEther, isAddress } from "viem";
import { ConnectButton } from "./ConnectButton";
import { SendPanel } from "./SendPanel";
const ADDR = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "0x0") as `0x${string}`;
const FONT = 'Georgia, "Times New Roman", serif';
const fmt = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const usd = (w?: bigint) => w === undefined ? "0.00" : Number(formatEther(w)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ABI = [
  { name: "create", type: "function", stateMutability: "nonpayable", inputs: [{ name: "title", type: "string" }, { name: "goal", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "fund", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "withdraw", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "get", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "goal", type: "uint256" }, { name: "raised", type: "uint256" }, { name: "closed", type: "bool" }, { name: "at", type: "uint256" }] }] },
  { name: "getMine", type: "function", stateMutability: "view", inputs: [{ name: "u", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
function Row({ id, me, busy, write }: { id: bigint; me?: string; busy: boolean; write: (fn: string, args: any[], value?: bigint) => void }) {
  const { data: p } = useReadContract({ address: ADDR, abi: ABI, functionName: "get", args: [id] });
  const [amt, setAmt] = useState("");
  if (!p) return null;
  const mine = me?.toLowerCase() === p.creator.toLowerCase();
  const pct = p.goal > 0n ? Math.min(100, Number(p.raised * 100n / p.goal)) : 0;
  return (<div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2 hover:border-emerald-500/40 transition-colors"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-emerald-500/15 grid place-items-center text-lg shrink-0">🤝</div><div className="flex-1 min-w-0"><div className="font-semibold truncate">{p.title || `#${id}`}</div><div className="text-[11px] text-gray-500">${usd(p.raised)} / ${usd(p.goal)} · {fmt(p.creator)}</div></div>{p.closed && <span className="text-[11px] text-gray-500 shrink-0">Closed</span>}</div>
    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: pct + "%" }} /></div>
    {!p.closed && <div className="flex gap-2 pt-1"><div className="relative flex-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span><input value={amt} onChange={e => setAmt(e.target.value)} type="number" placeholder="0.00" className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-7 pr-3 py-2 text-sm focus:outline-none" /></div>
      <button onClick={() => write("fund", [id], parseEther(amt || "0"))} disabled={busy || !(Number(amt) > 0)} className="px-4 py-2 bg-emerald-500 text-white font-bold rounded-xl hover:opacity-90 disabled:opacity-40 text-sm">{busy ? "…" : "Back"}</button>
      {mine && <button onClick={() => write("withdraw", [id])} disabled={busy} className="px-3 py-2 bg-gray-700 text-gray-200 rounded-xl hover:bg-gray-600 disabled:opacity-40 text-sm">Claim</button>}</div>}</div>);
}
export default function App() {
  const { address, isConnected } = useAccount();
  const [tab, setTab] = useState<string>("new"); const [form, setForm] = useState({ title: "", goal: "" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { writeContract, data: txHash, isPending, reset } = useWriteContract();
  const { isSuccess, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: txHash, query: { enabled: !!txHash } });
  useEffect(() => { if (!isSuccess) return; reset(); setForm({ title: "", goal: "" }); }, [isSuccess]); // eslint-disable-line
  const busy = isPending || isConfirming; const n = total !== undefined ? Number(total) : 0;
  const write = (fn: string, args: any[], value?: bigint) => writeContract({ address: ADDR, abi: ABI, functionName: fn as any, args, value });
  return (<div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col">
      <header className="sticky top-0 z-20 backdrop-blur-xl bg-[#0a0a0a]/80 border-b border-gray-800/80 px-5 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3"><span className="w-10 h-10 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 grid place-items-center text-xl shadow-lg shadow-emerald-500/30">🤝</span><div className="leading-tight"><div className="text-[15px] font-bold text-emerald-100" style={{ fontFamily: FONT }}>Arc Matchfund</div><div className="text-[10px] text-gray-500" style={{ fontFamily: FONT }}>Matched giving</div></div></div>
        <ConnectButton />
      </header>
      <main className="flex-1 w-full max-w-md mx-auto px-4 py-10 space-y-7">
        <div className="text-center space-y-2"><h1 className="text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-emerald-400" style={{ fontFamily: FONT }}>Match funding</h1><p className="text-gray-400 text-sm">Raise USDC toward a goal with matched contributions.</p></div>
        <div className="flex gap-1 bg-gray-900/60 border border-gray-800 rounded-2xl p-1 w-fit mx-auto">{([["new","New"],["browse","Campaigns"],["send","Send"]] as const).map(([t, label]) => <button key={t} onClick={() => setTab(t as any)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab === t ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/20" : "text-gray-400 hover:text-gray-200"}`}>{label}</button>)}</div>
        {busy && <div className="text-center text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl py-3 animate-pulse">{isPending ? "Confirm in wallet…" : "Processing…"}</div>}
        {tab === "browse" && (n > 0 ? <div className="space-y-3">{Array.from({ length: n }, (_, i) => BigInt(n - 1 - i)).map(id => <Row key={id.toString()} id={id} me={address} busy={busy} write={write} />)}</div> : <div className="text-center text-sm text-gray-500 py-10">Nothing yet 🤝</div>)}
        {tab === "new" && <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4">
          <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Campaign title" className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500" />
          <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">$</span><input value={form.goal} onChange={e => setForm(f => ({ ...f, goal: e.target.value }))} type="number" placeholder="Goal amount" className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-8 pr-4 py-3 text-lg font-semibold focus:outline-none focus:border-emerald-500" /></div>
          <button onClick={() => write("create", [form.title, parseEther(form.goal || "0")])} disabled={!isConnected || busy || !form.title} className="w-full py-3 font-bold rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:opacity-90 disabled:opacity-40">{busy ? "…" : "Create 🤝"}</button>
        </div>}
        {tab === "send" && <SendPanel heading="Send cross-chain" color="emerald" />}
      </main>
      <footer className="border-t border-gray-800 py-5 text-center text-gray-600 text-xs">Built on <a href="https://arc.network" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">Arc Network</a></footer>
    </div>
  );
}