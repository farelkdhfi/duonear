import {describe,expect,it} from 'vitest'
import {WRAPPED_TEMPLATES,getTemplateInfo,canAccessWrappedTemplate} from './template-registry'
import type {WrappedPlanAccess} from './types'
describe('wrapped registry',()=>{
  it('has unique IDs and all supported templates',()=>{
    expect(WRAPPED_TEMPLATES.map(t=>t.id).sort()).toEqual(['bloom','bold','minimal','night','noir','soft'])
  })
  it.each(WRAPPED_TEMPLATES)('resolves $id',template=>expect(getTemplateInfo(template.id)).toEqual(template))
  it('falls back to soft for unknown ID',()=>expect(getTemplateInfo('unknown').id).toBe('soft'))
  it.each(['free','plus','pro'] as const)('enforces %s template access',plan=>{
    const ranks:Record<WrappedPlanAccess,number>={free:0,plus:1,pro:2}
    for(const template of WRAPPED_TEMPLATES) expect(canAccessWrappedTemplate(template,plan)).toBe(ranks[plan]>=ranks[template.minPlan])
  })
})
