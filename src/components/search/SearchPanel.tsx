import React, { useState } from 'react';
import { Search, Replace, CaseSensitive, Regex, FileCode, Check } from 'lucide-react';
import { useIdeStore } from '../../store/ideStore';
import { FileNode } from '../../types';

export const SearchPanel: React.FC = () => {
  const {
    files,
    searchQuery,
    setSearchQuery,
    replaceQuery,
    setReplaceQuery,
    searchCaseSensitive,
    setSearchCaseSensitive,
    searchRegex,
    setSearchRegex,
    openFile,
    updateFileContent,
  } = useIdeStore();

  const [replacedCount, setReplacedCount] = useState<number | null>(null);

  // Search across workspace files
  const searchResults = React.useMemo(() => {
    if (!searchQuery.trim()) return [];

    const results: Array<{
      fileId: string;
      fileName: string;
      path: string;
      matches: Array<{ line: number; text: string; matchIndex: number }>;
    }> = [];

    const searchInNodes = (nodes: FileNode[]) => {
      for (const node of nodes) {
        if (node.type === 'file' && node.content) {
          const lines = node.content.split('\n');
          const fileMatches: Array<{ line: number; text: string; matchIndex: number }> = [];

          lines.forEach((lineText, lineIdx) => {
            let matchIndex = -1;
            if (searchRegex) {
              try {
                const flags = searchCaseSensitive ? 'g' : 'gi';
                const re = new RegExp(searchQuery, flags);
                if (re.test(lineText)) {
                  matchIndex = 0;
                }
              } catch (e) {
                // Invalid regex
              }
            } else {
              const target = searchCaseSensitive ? lineText : lineText.toLowerCase();
              const query = searchCaseSensitive ? searchQuery : searchQuery.toLowerCase();
              matchIndex = target.indexOf(query);
            }

            if (matchIndex !== -1) {
              fileMatches.push({
                line: lineIdx + 1,
                text: lineText.trim(),
                matchIndex,
              });
            }
          });

          if (fileMatches.length > 0) {
            results.push({
              fileId: node.id,
              fileName: node.name,
              path: node.path,
              matches: fileMatches,
            });
          }
        }

        if (node.children) {
          searchInNodes(node.children);
        }
      }
    };

    searchInNodes(files);
    return results;
  }, [files, searchQuery, searchCaseSensitive, searchRegex]);

  const handleReplaceAll = () => {
    if (!searchQuery) return;
    let totalReplaced = 0;

    const replaceInNodes = (nodes: FileNode[]) => {
      for (const node of nodes) {
        if (node.type === 'file' && node.content) {
          let updated = node.content;
          let count = 0;

          if (searchRegex) {
            try {
              const flags = searchCaseSensitive ? 'g' : 'gi';
              const re = new RegExp(searchQuery, flags);
              const matches = updated.match(re);
              count = matches ? matches.length : 0;
              updated = updated.replace(re, replaceQuery);
            } catch (e) {
              // Ignore invalid regex
            }
          } else {
            const queryEscaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const flags = searchCaseSensitive ? 'g' : 'gi';
            const re = new RegExp(queryEscaped, flags);
            const matches = updated.match(re);
            count = matches ? matches.length : 0;
            updated = updated.replace(re, replaceQuery);
          }

          if (count > 0) {
            totalReplaced += count;
            updateFileContent(node.id, updated);
          }
        }

        if (node.children) {
          replaceInNodes(node.children);
        }
      }
    };

    replaceInNodes(files);
    setReplacedCount(totalReplaced);
    setTimeout(() => setReplacedCount(null), 3000);
  };

  return (
    <div className="h-full flex flex-col bg-[#18181b] text-zinc-300 select-none p-3 text-xs">
      <span className="font-semibold uppercase tracking-wider text-zinc-400 mb-3">
        Search & Replace
      </span>

      {/* Inputs */}
      <div className="space-y-2 mb-4">
        {/* Search input */}
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5" />
          <input
            type="text"
            placeholder="Search code across files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 rounded-lg pl-8 pr-16 py-1.5 text-white outline-none"
          />
          <div className="absolute right-1.5 flex items-center gap-1">
            <button
              onClick={() => setSearchCaseSensitive(!searchCaseSensitive)}
              title="Match Case"
              className={`p-1 rounded ${
                searchCaseSensitive ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <CaseSensitive className="w-3 h-3" />
            </button>
            <button
              onClick={() => setSearchRegex(!searchRegex)}
              title="Use Regular Expression"
              className={`p-1 rounded ${
                searchRegex ? 'bg-indigo-600 text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Regex className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Replace input */}
        <div className="relative flex items-center">
          <Replace className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5" />
          <input
            type="text"
            placeholder="Replace with..."
            value={replaceQuery}
            onChange={(e) => setReplaceQuery(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-700 focus:border-indigo-500 rounded-lg pl-8 pr-16 py-1.5 text-white outline-none"
          />
          <button
            onClick={handleReplaceAll}
            disabled={!searchQuery || searchResults.length === 0}
            title="Replace All Matches"
            className="absolute right-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded transition-all"
          >
            Replace All
          </button>
        </div>

        {replacedCount !== null && (
          <div className="text-[11px] text-emerald-400 flex items-center gap-1">
            <Check className="w-3 h-3" /> Replaced {replacedCount} occurrence{replacedCount === 1 ? '' : 's'}.
          </div>
        )}
      </div>

      {/* Results List */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {searchQuery && (
          <div className="text-[11px] text-zinc-400 font-medium border-b border-zinc-800 pb-1">
            Found {searchResults.reduce((acc, r) => acc + r.matches.length, 0)} match(es) in {searchResults.length} file(s)
          </div>
        )}

        {searchResults.map((res) => (
          <div key={res.fileId} className="bg-zinc-900/60 rounded-lg p-2 border border-zinc-800">
            <div
              onClick={() => openFile(res.fileId)}
              className="flex items-center gap-1.5 font-medium text-indigo-300 hover:text-indigo-200 cursor-pointer mb-1.5"
            >
              <FileCode className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>{res.fileName}</span>
              <span className="text-[10px] text-zinc-500">({res.matches.length})</span>
            </div>

            <div className="space-y-1">
              {res.matches.map((m, idx) => (
                <div
                  key={idx}
                  onClick={() => openFile(res.fileId)}
                  className="p-1 rounded bg-zinc-950/50 hover:bg-zinc-800/80 cursor-pointer text-[11px] font-mono text-zinc-300 flex items-center gap-2 truncate"
                >
                  <span className="text-zinc-500 w-6 text-right shrink-0">{m.line}:</span>
                  <span className="truncate">{m.text}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {!searchQuery && (
          <div className="text-center text-zinc-500 pt-8">
            Type a term above to search across all workspace files.
          </div>
        )}
      </div>
    </div>
  );
};
