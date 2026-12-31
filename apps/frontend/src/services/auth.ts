import api, { TOKEN_KEY } from './api'

export interface AuthUser {
  _id: string
  firstName: string
  lastName: string
  email: string
  role: 'student' | 'teacher' | 'guardian' | 'admin'
  schoolId?: string
}

interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export async function login(
  email: string,
  password: string,
): Promise<AuthUser> {
  const response = await api.post<LoginResponse>('/auth/login', {
    email,
    password,
  })

  const { accessToken, user } = response.data

  localStorage.setItem(TOKEN_KEY, accessToken)
  localStorage.setItem('soma-care-user', JSON.stringify(user))

  return user
}

export function getStoredUser(): AuthUser | null {
  const savedUser = localStorage.getItem('soma-care-user')
  const token = localStorage.getItem(TOKEN_KEY)

  if (!savedUser || !token) {
    return null
  }

  try {
    return JSON.parse(savedUser) as AuthUser
  } catch {
    localStorage.removeItem('soma-care-user')
    localStorage.removeItem(TOKEN_KEY)
    return null
  }
}

export function logout(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem('soma-care-user')
}
