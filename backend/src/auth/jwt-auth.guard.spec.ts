import { ExecutionContext } from '@nestjs/common'
import { JwtAuthGuard } from './jwt-auth.guard.js'

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard

  beforeEach(() => {
    guard = new JwtAuthGuard()
  })

  it('should be defined', () => {
    expect(guard).toBeDefined()
  })

  it('should inherit the canActivate method from Passport AuthGuard', () => {
    expect(typeof Object.getPrototypeOf(guard).canActivate).toBe('function')
  })

  it('should retrieve the HTTP request from the execution context', () => {
    const mockRequest = {
      headers: {
        authorization: 'Bearer test-token',
      },
    }

    const context = {
      switchToHttp: () => ({
        getRequest: () => mockRequest,
      }),
    } as unknown as ExecutionContext

    expect(guard.getRequest(context)).toBe(mockRequest)
  })

  it('should inherit the handleRequest method from Passport AuthGuard', () => {
    expect(typeof Object.getPrototypeOf(guard).handleRequest).toBe('function')
  })
})
