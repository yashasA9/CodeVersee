import React, { useCallback, useEffect, useState } from 'react';
import { Check, Download, ExternalLink, Loader2, Package, RefreshCw, Search, Trash2 } from 'lucide-react';
import { changePackage, listPackages, searchPackages, type InstalledPackage, type PackageEcosystem, type PackageSearchResult } from '../../services/executionService';

export const ExtensionsPanel: React.FC = () => {
  const [ecosystem, setEcosystem] = useState<PackageEcosystem>('python');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PackageSearchResult[]>([]);
  const [installed, setInstalled] = useState<InstalledPackage[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [installingName, setInstallingName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refreshInstalled = useCallback(async () => {
    try { setInstalled(await listPackages(ecosystem)); }
    catch (err: any) { setError(err?.message || 'Unable to load installed packages.'); }
  }, [ecosystem]);

  useEffect(() => { setResults([]); setQuery(''); setError(''); void refreshInstalled(); }, [refreshInstalled]);

  const search = async () => {
    if (query.trim().length < 2) return;
    setIsSearching(true); setError(''); setNotice('');
    try { setResults(await searchPackages(ecosystem, query.trim())); }
    catch (err: any) { setResults([]); setError(err?.message || 'Package search failed.'); }
    finally { setIsSearching(false); }
  };

  const install = async (name: string) => {
    setInstallingName(name); setError(''); setNotice('');
    try { await changePackage('install', ecosystem, name); setNotice(`${name} installed successfully.`); await refreshInstalled(); }
    catch (err: any) { setError(err?.message || `Unable to install ${name}.`); }
    finally { setInstallingName(null); }
  };

  const uninstall = async (name: string) => {
    setInstallingName(name); setError(''); setNotice('');
    try { await changePackage('uninstall', ecosystem, name); setNotice(`${name} uninstalled.`); await refreshInstalled(); }
    catch (err: any) { setError(err?.message || `Unable to uninstall ${name}.`); }
    finally { setInstallingName(null); }
  };

  const installedNames = new Set(installed.map((item) => item.name.toLowerCase()));
  return <div className="flex h-full flex-col bg-[#18181b] p-3 text-xs text-zinc-300">
    <div className="mb-3 flex items-center justify-between"><span className="font-semibold uppercase tracking-wider text-zinc-400">Package registry</span><button onClick={() => void refreshInstalled()} title="Refresh installed packages" className="rounded p-1 hover:bg-zinc-800"><RefreshCw className="h-3.5 w-3.5" /></button></div>
    <div className="mb-3 grid grid-cols-2 rounded-lg border border-zinc-700 bg-zinc-900 p-1">{(['python','node'] as PackageEcosystem[]).map((value) => <button key={value} onClick={() => setEcosystem(value)} className={`rounded px-2 py-1.5 font-medium ${ecosystem === value ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'}`}>{value === 'python' ? 'PyPI / pip' : 'npm registry'}</button>)}</div>
    <form onSubmit={(event) => { event.preventDefault(); void search(); }} className="mb-3 flex gap-2"><div className="relative min-w-0 flex-1"><Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search available packages…" className="w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 pl-8 pr-2 text-white outline-none focus:border-indigo-500" /></div><button disabled={isSearching || query.trim().length < 2} className="rounded-lg bg-indigo-600 px-3 font-semibold text-white hover:bg-indigo-500 disabled:bg-zinc-700">{isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}</button></form>
    {installingName && <div className="mb-3"><div className="mb-1 flex justify-between text-[10px] text-indigo-300"><span>{installedNames.has(installingName.toLowerCase()) ? 'Removing' : 'Installing'} {installingName}</span><span>Please wait…</span></div><div role="progressbar" aria-label={`Package operation in progress for ${installingName}`} className="h-1.5 overflow-hidden rounded-full bg-zinc-800"><div className="h-full w-1/3 animate-[package-progress_1.1s_ease-in-out_infinite] rounded-full bg-indigo-500" /></div></div>}
    {error && <div className="mb-3 rounded border border-red-900/60 bg-red-950/30 p-2 text-red-300">{error}</div>}{notice && <div className="mb-3 flex items-center gap-1.5 rounded border border-emerald-900/50 bg-emerald-950/20 p-2 text-emerald-300"><Check className="h-3.5 w-3.5" />{notice}</div>}
    <div className="min-h-0 flex-1 overflow-y-auto space-y-4">
      <section><h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">Search results ({results.length})</h3>{results.length === 0 ? <p className="rounded border border-dashed border-zinc-800 p-4 text-center text-zinc-500">Search the registry, then choose exactly what to install.</p> : <div className="space-y-2">{results.map((item) => { const isInstalled=installedNames.has(item.name.toLowerCase()); return <article key={item.name} className="rounded-lg border border-zinc-800 bg-zinc-900 p-2.5"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="truncate font-semibold text-white">{item.name}</div><div className="font-mono text-[10px] text-indigo-300">{item.version}</div></div><button onClick={() => void install(item.name)} disabled={isInstalled || Boolean(installingName)} className="flex shrink-0 items-center gap-1 rounded bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-500 disabled:bg-zinc-700 disabled:text-zinc-400">{isInstalled ? <><Check className="h-3 w-3" />Installed</> : <><Download className="h-3 w-3" />Install</>}</button></div><p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-zinc-400">{item.description}</p>{item.homepage && <a href={item.homepage} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[10px] text-sky-400 hover:underline">Package page <ExternalLink className="h-2.5 w-2.5" /></a>}</article>; })}</div>}</section>
      <section><h3 className="mb-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">Installed ({installed.length})</h3><div className="space-y-1.5">{installed.map((item) => <div key={item.name} className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 p-2"><div><span className="flex items-center gap-1 font-medium text-white"><Package className="h-3 w-3 text-indigo-400" />{item.name}</span><span className="font-mono text-[10px] text-zinc-500">{item.version}</span></div><button onClick={() => void uninstall(item.name)} disabled={Boolean(installingName)} title={`Uninstall ${item.name}`} className="rounded p-1.5 text-zinc-500 hover:bg-red-950/40 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></button></div>)}</div></section>
    </div>
  </div>;
};
