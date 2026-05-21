import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { apiPost } from '@/lib/api';
import { useAuthStore } from '@/stores/auth.store';

const schema = z.object({
  tenantName: z.string().min(2, 'Mínimo 2 caracteres').max(100),
  userName:   z.string().min(2, 'Mínimo 2 caracteres').max(100),
  email:      z.string().email('Email inválido'),
  password:   z.string()
    .min(8, 'Mínimo 8 caracteres')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, '1 maiúscula, 1 minúscula, 1 número'),
});
type FormData = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const {
    register, handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    try {
      const res = await apiPost<{
        accessToken: string;
        user: { id: string; name: string; email: string; avatarUrl: string | null; isOwner: boolean };
        tenant: { id: string; name: string; plan: string; trialExpiresAt: string | null };
      }>('/auth/register', data);

      setAuth(res.accessToken, res.user, res.tenant);
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message ?? 'Erro ao criar conta';
      setError('root', { message: String(msg) });
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-brand-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-xl font-bold">F</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Criar sua família</h1>
          <p className="text-gray-500 mt-1">90 dias grátis para testar</p>
        </div>

        <div className="card p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {errors.root && (
              <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">
                {errors.root.message}
              </div>
            )}

            <div>
              <label className="label">Nome da família</label>
              <input
                {...register('tenantName')}
                className="input"
                placeholder="Família Silva"
              />
              {errors.tenantName && (
                <p className="text-red-500 text-xs mt-1">{errors.tenantName.message}</p>
              )}
            </div>

            <div>
              <label className="label">Seu nome</label>
              <input
                {...register('userName')}
                className="input"
                placeholder="João Silva"
              />
              {errors.userName && (
                <p className="text-red-500 text-xs mt-1">{errors.userName.message}</p>
              )}
            </div>

            <div>
              <label className="label">Email</label>
              <input
                {...register('email')}
                type="email"
                className="input"
                placeholder="joao@silva.com"
              />
              {errors.email && (
                <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="label">Senha</label>
              <input
                {...register('password')}
                type="password"
                className="input"
                placeholder="Mínimo 8 caracteres"
              />
              {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full"
            >
              {isSubmitting ? 'Criando...' : 'Começar grátis'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-500 mt-4">
          Já tem conta?{' '}
          <Link to="/login" className="text-brand-600 font-medium hover:underline">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
