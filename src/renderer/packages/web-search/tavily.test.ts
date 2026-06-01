import { describe, expect, it, vi } from 'vitest'

vi.mock('ofetch', () => ({
  ofetch: vi.fn(),
}))

import { ofetch } from 'ofetch'
import { TavilySearch } from './tavily'

const mockOfetch = vi.mocked(ofetch)

describe('TavilySearch', () => {
  describe('search', () => {
    it('returns mapped items on success', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [
          { title: 'Page A', url: 'https://a.example.com', content: 'snippet A' },
          { title: 'Page B', url: 'https://b.example.com', content: 'snippet B' },
        ],
      })

      const search = new TavilySearch('test-key')
      const result = await search.search('test query')

      expect(result.items).toEqual([
        { title: 'Page A', link: 'https://a.example.com', snippet: 'snippet A' },
        { title: 'Page B', link: 'https://b.example.com', snippet: 'snippet B' },
      ])
    })

    it('sends correct request to Tavily API', async () => {
      mockOfetch.mockResolvedValueOnce({ results: [] })

      const search = new TavilySearch('my-api-key')
      await search.search('hello world')

      expect(mockOfetch).toHaveBeenCalledWith('https://api.tavily.com/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer my-api-key',
        },
        body: {
          query: 'hello world',
          search_depth: 'basic',
          include_domains: [],
          exclude_domains: [],
        },
        signal: undefined,
      })
    })

    it('forwards abort signal', async () => {
      mockOfetch.mockResolvedValueOnce({ results: [] })
      const controller = new AbortController()

      const search = new TavilySearch('key')
      await search.search('q', controller.signal)

      expect(mockOfetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ signal: controller.signal })
      )
    })

    it('returns empty items when response.results is missing', async () => {
      mockOfetch.mockResolvedValueOnce({})

      const search = new TavilySearch('key')
      const result = await search.search('q')

      expect(result.items).toEqual([])
    })

    it('throws on network error instead of returning empty results', async () => {
      mockOfetch.mockRejectedValueOnce(new Error('Network error'))

      const search = new TavilySearch('key')
      await expect(search.search('q')).rejects.toThrow('Network error')
    })

    it('throws on API error instead of returning empty results', async () => {
      mockOfetch.mockRejectedValueOnce(new Error('401 Unauthorized'))

      const search = new TavilySearch('key')
      await expect(search.search('q')).rejects.toThrow('401 Unauthorized')
    })
  })

  describe('parseLink', () => {
    it('returns extracted content on success', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [{ url: 'https://example.com/page', raw_content: 'Full page content here' }],
      })

      const search = new TavilySearch('key')
      const result = await search.parseLink('https://example.com/page')

      expect(result).toEqual({
        url: 'https://example.com/page',
        title: 'example.com',
        content: 'Full page content here',
      })
    })

    it('falls back to URL hostname for title since Extract API omits title', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [{ url: 'https://docs.github.com/en/rest', raw_content: 'content' }],
      })

      const search = new TavilySearch('key')
      const result = await search.parseLink('https://docs.github.com/en/rest')

      expect(result.title).toBe('docs.github.com')
    })

    it('uses input URL when result.url is empty', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [{ url: '', raw_content: 'content' }],
      })

      const search = new TavilySearch('key')
      const result = await search.parseLink('https://fallback.example.com/page')

      expect(result.url).toBe('https://fallback.example.com/page')
      expect(result.title).toBe('fallback.example.com')
    })

    it('throws when extract API returns no results', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [],
        failed_results: [{ url: 'https://fail.example.com' }],
      })

      const search = new TavilySearch('key')
      await expect(search.parseLink('https://fail.example.com')).rejects.toThrow(
        /Tavily extract API returned no results/
      )
    })

    it('returns empty content when raw_content is missing', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [{ url: 'https://example.com' }],
      })

      const search = new TavilySearch('key')
      const result = await search.parseLink('https://example.com')

      expect(result.content).toBe('')
    })

    it('sends correct request to Tavily extract API', async () => {
      mockOfetch.mockResolvedValueOnce({
        results: [{ url: 'https://example.com', raw_content: 'c' }],
      })

      const search = new TavilySearch('extract-key')
      await search.parseLink('https://example.com')

      expect(mockOfetch).toHaveBeenCalledWith('https://api.tavily.com/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer extract-key',
        },
        body: { urls: ['https://example.com'] },
        signal: undefined,
      })
    })
  })

  it('reports supportsParseLink = true', () => {
    const search = new TavilySearch('key')
    expect(search.supportsParseLink).toBe(true)
  })
})
