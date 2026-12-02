
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from 'vitest'

import {
  adminClient,
  createTestUser,
  type TestUser,
} from '../helpers/integration'

describe('Relationship membership security', () => {
  const admin = adminClient()
  const users: TestUser[] = []

  let owner: TestUser
  let partner: TestUser
  let relationshipId: string
  let inviteCode: string

  beforeAll(async () => {
    owner = await createTestUser(admin, 'secowner')
    users.push(owner)

    partner = await createTestUser(admin, 'secpartner')
    users.push(partner)

    const { data, error } = await owner.client.rpc(
      'create_relationship',
      {
        p_relationship_name: 'Security Test',
        p_started_at: '2024-01-01',
      },
    )

    expect(error).toBeNull()
    expect(data).toBeTruthy()

    relationshipId = data.id
    inviteCode = data.invite_code
  })

  afterAll(async () => {
    if (relationshipId) {
      const { error } = await admin
        .from('relationships')
        .delete()
        .eq('id', relationshipId)

      expect(error).toBeNull()
    }

    for (const user of users) {
      const { error } =
        await admin.auth.admin.deleteUser(user.id)

      expect(error).toBeNull()
    }
  })

  it('allows relationship creation through RPC', async () => {
    const { data, error } = await admin
      .from('relationship_members')
      .select('user_id')
      .eq('relationship_id', relationshipId)

    expect(error).toBeNull()
    expect(data).toEqual([{ user_id: owner.id }])
  })

  it('rejects direct membership insertion without invite code', async () => {
    const { error } = await partner.client
      .from('relationship_members')
      .insert({
        relationship_id: relationshipId,
        user_id: partner.id,
      })

    const { data, error: readError } = await admin
      .from('relationship_members')
      .select('user_id')
      .eq('relationship_id', relationshipId)

    // Restore the fixture if an unexpected insertion succeeds.
    if (!error) {
      const cleanup = await admin
        .from('relationship_members')
        .delete()
        .eq('relationship_id', relationshipId)
        .eq('user_id', partner.id)

      expect(cleanup.error).toBeNull()
    }

    expect(readError).toBeNull()
    expect(error).not.toBeNull()
    expect(data).toEqual([{ user_id: owner.id }])
  })

  it('still allows joining through a valid invite code', async () => {
    const { error } = await partner.client.rpc(
      'join_relationship',
      {
        p_invite_code: inviteCode,
      },
    )

    expect(error).toBeNull()

    const { data, error: readError } = await admin
      .from('relationship_members')
      .select('user_id')
      .eq('relationship_id', relationshipId)

    expect(readError).toBeNull()
    expect(data).toHaveLength(2)
    expect(data).toEqual(
      expect.arrayContaining([
        { user_id: owner.id },
        { user_id: partner.id },
      ]),
    )
  })
})
