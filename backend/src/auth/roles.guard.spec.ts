import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { RolesGuard } from './roles.guard.js'
import { ROLES_KEY } from './decorators/roles.decorator.js'

describe('RolesGuard', () => {
  let guard: RolesGuard
  let reflector: Reflector

  const mockContext = (
    role?: string,
    authenticated = true,
  ): ExecutionContext => {
    return {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: authenticated ? { role } : undefined,
        }),
      }),
    } as unknown as ExecutionContext
  }

  beforeEach(() => {
    reflector = {
      getAllAndOverride: vi.fn(),
    } as unknown as Reflector

    guard = new RolesGuard(reflector)
  })

  it('should be defined', () => {
    expect(guard).toBeDefined()
  })

  it('should allow access when no roles are required', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined)

    expect(guard.canActivate(mockContext('ADMIN'))).toBe(true)
  })

  it('should allow access when the required roles array is empty', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([])

    expect(guard.canActivate(mockContext('ADMIN'))).toBe(true)
  })

  it('should allow access when the user has the required role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN'])

    expect(guard.canActivate(mockContext('ADMIN'))).toBe(true)
  })

  it('should deny access when the user does not have the required role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN'])

    expect(guard.canActivate(mockContext('EMPLOYEE'))).toBe(false)
  })

  it('should deny access when the request has no authenticated user', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN'])

    expect(guard.canActivate(mockContext())).toBe(false)
  })

  it('should retrieve roles using handler and class metadata', () => {
    const getAllAndOverrideSpy = vi
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['ADMIN'])

    const context = mockContext('ADMIN')

    guard.canActivate(context)

    expect(getAllAndOverrideSpy).toHaveBeenCalledWith(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
  })

  it('should deny access when the authenticated user has no role', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['ADMIN'])

    expect(guard.canActivate(mockContext(undefined, true))).toBe(false)
  })
})
