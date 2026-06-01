import { describe, expect, it } from 'vitest'
import { ProviderSettingsSchema } from './settings'

describe('ProviderSettingsSchema credential fields', () => {
  it('accepts the generic credential field names (accessKey, secretKey, sessionToken, region)', () => {
    const result = ProviderSettingsSchema.parse({
      accessKey: 'AKIAIOSFODNN7EXAMPLE',
      secretKey: 'wJalrXUtnFEMI/EXAMPLEKEY',
      sessionToken: 'FwoGZXIvY...TOKEN',
      region: 'us-west-2',
    })

    expect(result.accessKey).toBe('AKIAIOSFODNN7EXAMPLE')
    expect(result.secretKey).toBe('wJalrXUtnFEMI/EXAMPLEKEY')
    expect(result.sessionToken).toBe('FwoGZXIvY...TOKEN')
    expect(result.region).toBe('us-west-2')
  })

  it('falls back to undefined for optional credential fields', () => {
    const result = ProviderSettingsSchema.parse({})

    expect(result.accessKey).toBeUndefined()
    expect(result.secretKey).toBeUndefined()
    expect(result.sessionToken).toBeUndefined()
    expect(result.region).toBeUndefined()
  })

  it('does not accept the old aws-prefixed field names', () => {
    const result = ProviderSettingsSchema.parse({
      awsAccessKeyId: 'AKID',
      awsSecretAccessKey: 'SECRET',
      awsSessionToken: 'TOKEN',
      awsRegion: 'us-east-1',
    })

    // Old fields are stripped by the schema (not declared)
    expect(result).not.toHaveProperty('awsAccessKeyId')
    expect(result).not.toHaveProperty('awsSecretAccessKey')
    expect(result).not.toHaveProperty('awsSessionToken')
    expect(result).not.toHaveProperty('awsRegion')
  })

  it('preserves credential fields alongside standard API fields', () => {
    const result = ProviderSettingsSchema.parse({
      apiKey: 'sk-test',
      apiHost: 'https://api.example.com',
      accessKey: 'AKID',
      secretKey: 'SECRET',
      region: 'eu-west-1',
      models: [{ modelId: 'anthropic.claude-v2' }],
    })

    expect(result.apiKey).toBe('sk-test')
    expect(result.apiHost).toBe('https://api.example.com')
    expect(result.accessKey).toBe('AKID')
    expect(result.secretKey).toBe('SECRET')
    expect(result.region).toBe('eu-west-1')
    expect(result.models).toEqual([{ modelId: 'anthropic.claude-v2' }])
  })
})
