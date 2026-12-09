import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Mail, Scissors } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const schema = z.object({
  email: z.string().trim().email('Escribe un correo electrónico válido.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
})

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data) => {
    setLoginError('')
    try {
      await login(data)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error.status === 401) {
        setLoginError('El correo o la contraseña no son correctos.')
      } else if (error.status === 429) {
        setLoginError('Has hecho varios intentos. Espera un momento y vuelve a intentarlo.')
      } else {
        setLoginError('No pudimos iniciar sesión. Intenta de nuevo en unos segundos.')
      }
    }
  }

  return (
    <main className="login-page">
      <div className="login-composition">
        <div className="login-brand-panel">
          <div className="login-wordmark">
            <span className="studio-mark"><Scissors size={21} aria-hidden="true" /></span>
            <span>ModaMedidas</span>
          </div>
          <div className="login-visual" aria-hidden="true">
            <div className="login-pattern login-pattern-left" />
            <div className="login-pattern login-pattern-right" />
            <div className="login-pattern-seam" />
            <div className="login-tape" />
          </div>
        </div>

        <section className="login-form-panel" aria-labelledby="login-title">
          <div className="login-form-wrap">
            <h1 id="login-title">Iniciar sesión</h1>
            <form noValidate onSubmit={handleSubmit(onSubmit, () => setLoginError(''))} onChange={() => {
              if (loginError) setLoginError('')
            }} className="login-form">
              <div>
                <label htmlFor="login-email">Correo electrónico</label>
                <div className="login-input">
                  <Mail size={18} aria-hidden="true" />
                  <input
                    {...register('email')}
                    id="login-email"
                    type="email"
                    placeholder="nombre@ejemplo.com"
                    autoComplete="username"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'login-email-error' : undefined}
                  />
                </div>
                {errors.email && <p id="login-email-error" className="login-field-error">{errors.email.message}</p>}
              </div>
              <div>
                <label htmlFor="login-password">Contraseña</label>
                <div className="login-input">
                  <input
                    {...register('password')}
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Tu contraseña"
                    autoComplete="current-password"
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                  />
                  <button type="button" className="login-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                    {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                  </button>
                </div>
                {errors.password && <p id="login-password-error" className="login-field-error">{errors.password.message}</p>}
              </div>
              {loginError && <p role="alert" className="login-error">{loginError}</p>}
              <button type="submit" disabled={isSubmitting} className="btn-primary login-submit">
                {isSubmitting ? 'Iniciando sesión…' : <>Entrar <ArrowRight size={18} aria-hidden="true" /></>}
              </button>
            </form>
            <p className="login-register">¿No tienes cuenta? <Link to="/register">Crear una cuenta</Link></p>
          </div>
        </section>
      </div>
    </main>
  )
}
