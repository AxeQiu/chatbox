import { describe, expect, it, vi } from 'vitest'

const createAmazonBedrockMock = vi.fn()

vi.mock('@ai-sdk/amazon-bedrock', () => ({
  createAmazonBedrock: (...args: unknown[]) => createAmazonBedrockMock(...args),
}))

vi.mock('../../../models/abstract-ai-sdk', () => {
  return {
    default: class StubAbstractAISDKModel {
      constructor(public options: unknown) {}
      protected getProvider() {
        return undefined
      }
      protected getChatModel() {
        return undefined
      }
      protected getCallSettings() {
        return {}
      }
    },
  }
})

import Bedrock from './bedrock'

const stubDeps = {
  request: { fetchWithOptions: vi.fn(), apiRequest: vi.fn() },
  storage: { saveImage: vi.fn(), getImage: vi.fn() },
  sentry: { captureException: vi.fn(), captureMessage: vi.fn() },
} as never

describe('Bedrock credential field mapping', () => {
  it('maps generic field names to AWS SDK config', () => {
    const mockProvider = { languageModel: vi.fn() }
    createAmazonBedrockMock.mockReturnValue(mockProvider)

    const bedrock = new Bedrock(
      {
        accessKey: 'AKIAIOSFODNN7EXAMPLE',
        secretKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        region: 'us-west-2',
        model: { modelId: 'anthropic.claude-v2' },
      },
      stubDeps
    )

    // Call getProvider via the prototype to verify the mapping
    const provider = (bedrock as unknown as { getProvider: () => unknown }).getProvider()

    expect(createAmazonBedrockMock).toHaveBeenCalledWith({
      region: 'us-west-2',
      accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
      secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    })
    expect(provider).toBe(mockProvider)
  })

  it('includes sessionToken when provided', () => {
    createAmazonBedrockMock.mockReturnValue({ languageModel: vi.fn() })

    const bedrock = new Bedrock(
      {
        accessKey: 'AKID',
        secretKey: 'SECRET',
        sessionToken: 'SESSION_TOKEN_VALUE',
        region: 'eu-west-1',
        model: { modelId: 'anthropic.claude-v2' },
      },
      stubDeps
    )

    ;(bedrock as unknown as { getProvider: () => unknown }).getProvider()

    expect(createAmazonBedrockMock).toHaveBeenCalledWith({
      region: 'eu-west-1',
      accessKeyId: 'AKID',
      secretAccessKey: 'SECRET',
      sessionToken: 'SESSION_TOKEN_VALUE',
    })
  })

  it('omits sessionToken when not provided', () => {
    createAmazonBedrockMock.mockReturnValue({ languageModel: vi.fn() })

    const bedrock = new Bedrock(
      {
        accessKey: 'AKID',
        secretKey: 'SECRET',
        region: 'ap-northeast-1',
        model: { modelId: 'anthropic.claude-v2' },
      },
      stubDeps
    )

    ;(bedrock as unknown as { getProvider: () => unknown }).getProvider()

    const call = createAmazonBedrockMock.mock.calls[0]?.[0]
    expect(call).not.toHaveProperty('sessionToken')
  })

  it('passes model options through to getCallSettings', () => {
    createAmazonBedrockMock.mockReturnValue({ languageModel: vi.fn() })

    const bedrock = new Bedrock(
      {
        accessKey: 'AKID',
        secretKey: 'SECRET',
        region: 'us-east-1',
        model: { modelId: 'anthropic.claude-v2' },
        temperature: 0.7,
        topP: 0.9,
        maxOutputTokens: 4096,
      },
      stubDeps
    )

    const settings = (bedrock as unknown as { getCallSettings: (o: unknown) => unknown }).getCallSettings({})

    expect(settings).toEqual({
      temperature: 0.7,
      topP: 0.9,
      maxOutputTokens: 4096,
    })
  })
})
