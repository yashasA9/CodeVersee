import { packageRegistryConfig } from '../config';
import type { DependencyEcosystem } from '../execution';

export interface PackageSearchResult {
  name: string;
  version: string;
  description: string;
  homepage?: string;
}

let pypiProjectCache: string[] | null = null;

export async function searchRegistry(ecosystem: DependencyEcosystem, query: string): Promise<PackageSearchResult[]> {
  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 2) throw new Error('Enter at least two characters to search packages.');
  return ecosystem === 'node' ? searchNpm(normalizedQuery) : searchPypi(normalizedQuery);
}

async function searchNpm(query: string): Promise<PackageSearchResult[]> {
  if (!packageRegistryConfig.npmRegistryUrl) throw new Error('NPM_REGISTRY_URL is not configured.');
  const url = new URL('/-/v1/search', packageRegistryConfig.npmRegistryUrl);
  url.searchParams.set('text', query);
  url.searchParams.set('size', String(packageRegistryConfig.searchResultLimit));
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`npm registry search failed (${response.status}).`);
  const data = await response.json() as { objects?: Array<{ package?: { name?: string; version?: string; description?: string; links?: { homepage?: string; npm?: string } } }> };
  return (data.objects ?? []).flatMap(({ package: item }) => item?.name ? [{
    name: item.name,
    version: item.version || 'unknown',
    description: item.description || 'No description provided.',
    homepage: item.links?.homepage || item.links?.npm,
  }] : []);
}

async function searchPypi(query: string): Promise<PackageSearchResult[]> {
  if (!packageRegistryConfig.pypiUrl) throw new Error('PYPI_URL is not configured.');
  if (!pypiProjectCache) {
    const response = await fetch(`${packageRegistryConfig.pypiUrl}/simple/`, {
      headers: { Accept: 'application/vnd.pypi.simple.v1+json' },
    });
    if (!response.ok) throw new Error(`PyPI index search failed (${response.status}).`);
    const data = await response.json() as { projects?: Array<{ name?: string }> };
    pypiProjectCache = (data.projects ?? []).flatMap((project) => project.name ? [project.name] : []);
  }

  const needle = normalizePackageName(query);
  const names = pypiProjectCache
    .filter((name) => normalizePackageName(name).includes(needle))
    .sort((left, right) => packageScore(left, needle) - packageScore(right, needle) || left.localeCompare(right))
    .slice(0, packageRegistryConfig.searchResultLimit);

  const results = await Promise.all(names.map(async (name): Promise<PackageSearchResult> => {
    try {
      const response = await fetch(`${packageRegistryConfig.pypiUrl}/pypi/${encodeURIComponent(name)}/json`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error();
      const data = await response.json() as { info?: { name?: string; version?: string; summary?: string; home_page?: string; project_url?: string } };
      return {
        name: data.info?.name || name,
        version: data.info?.version || 'unknown',
        description: data.info?.summary || 'No description provided.',
        homepage: data.info?.home_page || data.info?.project_url,
      };
    } catch {
      return { name, version: 'unknown', description: 'Metadata unavailable.' };
    }
  }));
  return results;
}

function normalizePackageName(value: string): string {
  return value.toLowerCase().replace(/[-_.]+/g, '-');
}

function packageScore(name: string, query: string): number {
  const normalized = normalizePackageName(name);
  if (normalized === query) return 0;
  if (normalized.startsWith(query)) return 1;
  return 2 + normalized.indexOf(query) / 1000;
}
