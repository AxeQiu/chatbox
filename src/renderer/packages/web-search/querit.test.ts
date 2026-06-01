import { describe, expect, it, vi } from 'vitest'

vi.mock('ofetch', () => ({
  ofetch: vi.fn(),
}))

import { ofetch } from 'ofetch'
import { QUERIT_SEARCH_URL, QueritSearch } from './querit'

const mockOfetch = vi.mocked(ofetch)

describe('QueritSearch', () => {
  it('returns mapped items on success', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: {
        result: [
          { title: 'Result 1', url: 'https://one.example.com', snippet: 'snippet 1' },
          { title: 'Result 2', url: 'https://two.example.com', snippet: 'snippet 2' },
        ],
      },
    })

    const search = new QueritSearch('test-key')
    const result = await search.search('test query')

    expect(result.items).toEqual([
      { title: 'Result 1', link: 'https://one.example.com', snippet: 'snippet 1' },
      { title: 'Result 2', link: 'https://two.example.com', snippet: 'snippet 2' },
    ])
  })

  it('sends correct request with default options', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: { result: [] },
    })

    const search = new QueritSearch('my-api-key')
    await search.search('hello')

    expect(mockOfetch).toHaveBeenCalledWith(QUERIT_SEARCH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer my-api-key',
      },
      body: { query: 'hello', count: 5 },
      signal: undefined,
    })
  })

  it('includes time range filter when configured', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: { result: [] },
    })

    const search = new QueritSearch('key', 10, 'week')
    await search.search('q')

    expect(mockOfetch).toHaveBeenCalledWith(
      QUERIT_SEARCH_URL,
      expect.objectContaining({
        body: { query: 'q', count: 10, filters: { timeRange: { date: 'week' } } },
      })
    )
  })

  it('treats "none" timeRange as null (no filter)', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: { result: [] },
    })

    const search = new QueritSearch('key', 5, 'none')
    await search.search('q')

    expect(mockOfetch).toHaveBeenCalledWith(
      QUERIT_SEARCH_URL,
      expect.objectContaining({
        body: { query: 'q', count: 5 },
      })
    )
  })

  it('returns empty items when API returns non-200 error_code', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 400,
      error: 'Bad request',
    })

    const search = new QueritSearch('key')
    const result = await search.search('q')

    expect(result.items).toEqual([])
  })

  it('returns empty items when results structure is missing', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: null,
    })

    const search = new QueritSearch('key')
    const result = await search.search('q')

    expect(result.items).toEqual([])
  })

  it('returns empty items when results.result is not an array', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: { result: 'not-an-array' },
    })

    const search = new QueritSearch('key')
    const result = await search.search('q')

    expect(result.items).toEqual([])
  })

  it('throws on network error instead of returning empty results', async () => {
    mockOfetch.mockRejectedValueOnce(new Error('Network error'))

    const search = new QueritSearch('key')
    await expect(search.search('q')).rejects.toThrow('Network error')
  })

  it('forwards abort signal', async () => {
    mockOfetch.mockResolvedValueOnce({
      error_code: 200,
      results: { result: [] },
    })
    const controller = new AbortController()

    const search = new QueritSearch('key')
    await search.search('q', controller.signal)

    expect(mockOfetch).toHaveBeenCalledWith(
      QUERIT_SEARCH_URL,
      expect.objectContaining({ signal: controller.signal })
    )
  })

  it('does not support parseLink', () => {
    const search = new QueritSearch('key')
    expect(search.supportsParseLink).toBe(false)
  })
})
