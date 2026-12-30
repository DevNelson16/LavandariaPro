import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';

import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/Auth/useAuth';
import { loginCustomer } from '../../services/auth';

function CustomerLoginPage() {
  const { customer, employee, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return (
      <Navigate
        to={customer && !employee ? '/cliente/dashboard' : '/dashboard'}
        replace
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const authData = await loginCustomer({ email, password });
      signIn(authData);
      navigate('/cliente/dashboard');
    } catch {
      setError(
        'Não foi possível iniciar a sessão. Verifique as suas credenciais.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <section className="w-full max-w-md rounded-card border border-gray-200 bg-surface p-8 shadow-sm sm:p-10">
        <header className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-text-main">
            LavandariaPro
          </h1>
          <p className="mt-2 text-sm text-text-muted">
            Área reservada de cliente
          </p>
        </header>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-text-main">
            Iniciar sessão
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            Consulte as suas encomendas e pagamentos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            id="email"
            name="email"
            label="Email"
            type="email"
            placeholder="nome@exemplo.pt"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="username"
          />

          <Input
            id="password"
            name="password"
            label="Palavra-passe"
            type="password"
            placeholder="Introduza a sua palavra-passe"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
          />

          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" isLoading={isLoading}>
            Entrar
          </Button>
        </form>

        <footer className="mt-8 border-t border-gray-100 pt-5">
          <Link
            to="/"
            className="block text-center text-sm text-primary hover:underline"
          >
            Voltar ao website
          </Link>
        </footer>
      </section>
    </main>
  );
}

export default CustomerLoginPage;
