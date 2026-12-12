import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Fingerprint, LoaderCircle, ShieldCheck } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'

import { apiFieldErrors, parseApiError } from '@/Api/apiError'
import { useLogin } from '@/Api/auth/useAuth'
import RHFInput from '@/Components/common/rhf-elements/RHFInput'
import RHFPassword from '@/Components/common/rhf-elements/RHFPassword'
import { Button } from '@/Components/ui/button'
import { MOCKS_ENABLED, ONEID_URL } from '@/Lib/env'
import { errorMessage } from '@/Lib/errorMessage'
import { safeRedirect } from '@/Lib/safeRedirect'

import { signInSchema, type SignInValues } from './signInSchema'

// Demo parollar faqat mock rejimida, alohida chunk'da yuklanadi
const DemoAccounts = lazy(() => import('./DemoAccounts'))

export default function SignInPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const login = useLogin()

  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { username: '', password: '' },
  })
  const rootError = form.formState.errors.root?.message

  const onSubmit = form.handleSubmit((values) =>
    login.mutateAsync(values).then(
      () => navigate(safeRedirect(params.get('from')), { replace: true }),
      (error: unknown) => {
        for (const [field, codes] of Object.entries(apiFieldErrors(error))) {
          if (field === 'username' || field === 'password') {
            form.setError(field, { message: `validation.${codes[0]?.toLowerCase() ?? 'required'}` })
          }
        }
        form.setError('root', { message: errorMessage(t, parseApiError(error)) })
      },
    ),
  )

  const pickDemo = (username: string, password: string) => {
    form.reset({ username, password })
  }

  return (
    <div className="w-full max-w-sm space-y-8">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">{t('auth.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('auth.subtitle')}</p>
      </div>

      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <RHFInput control={form.control} name="username" label={t('auth.username')} autoComplete="username" autoFocus />
        <RHFPassword
          control={form.control}
          name="password"
          label={t('auth.password')}
          autoComplete="current-password"
        />
        {rootError && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            <CircleAlert className="size-4 shrink-0" />
            {rootError}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-2" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting && <LoaderCircle className="animate-spin" />}
          {t('auth.submit')}
        </Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground uppercase">
          <span className="h-px flex-1 bg-border" />
          {t('auth.or')}
          <span className="h-px flex-1 bg-border" />
        </div>
        <Button asChild variant="outline" size="lg">
          <a href={ONEID_URL}>
            <Fingerprint />
            {t('auth.oneIdButton')}
          </a>
        </Button>
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0" />
          {t('auth.oneIdNote')}
        </p>
      </form>

      {MOCKS_ENABLED && (
        <Suspense>
          <DemoAccounts onPick={pickDemo} />
        </Suspense>
      )}
    </div>
  )
}
