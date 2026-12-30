import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { activateCustomer } from '../../services/auth';

function CustomerActivationPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(token ? '' : 'O link de ativação é inválido ou está incompleto.');
    const [isActivated, setIsActivated] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError('');

        if (!token) {
            setError('O link de ativação é inválido ou está incompleto.');
            return;
        }

        if (password.length < 12 || password.length > 72) {
            setError('A palavra-passe deve ter entre 12 e 72 caracteres.');
            return;
        }

        if (password !== confirmPassword) {
            setError('As palavras-passe não coincidem.');
            return;
        }

        setIsLoading(true);

        try {
            await activateCustomer(token, password);
            setIsActivated(true);
        } catch {
            setError(
                'Não foi possível ativar a conta. O link pode ter expirado ou já ter sido utilizado.',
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

                {isActivated ? (
                    <div>
                        <h2 className="text-xl font-semibold text-text-main">
                            Conta ativada!
                        </h2>

                        <p className="mt-3 text-sm text-text-muted">
                            A sua conta foi ativada com sucesso. Já pode iniciar sessão
                            com a sua palavra-passe.
                        </p>

                        <Link
                            to="/cliente/login"
                            className="mt-6 block text-center text-sm font-medium text-primary hover:underline"
                        >
                            Ir para o login
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="mb-6">
                            <h2 className="text-xl font-semibold text-text-main">
                                Ativar conta
                            </h2>

                            <p className="mt-1 text-sm text-text-muted">
                                Defina uma palavra-passe para aceder à sua área de cliente.
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <Input
                                id="password"
                                name="password"
                                label="Palavra-passe"
                                type="password"
                                placeholder="Mínimo de 12 caracteres"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                                minLength={12}
                                maxLength={72}
                                autoComplete="new-password"
                            />

                            <Input
                                id="confirmPassword"
                                name="confirmPassword"
                                label="Confirmar palavra-passe"
                                type="password"
                                placeholder="Repita a palavra-passe"
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                required
                                minLength={12}
                                maxLength={72}
                                autoComplete="new-password"
                            />

                            {error && (
                                <p className="text-sm text-danger" role="alert">
                                    {error}
                                </p>
                            )}

                            <Button
                                type="submit"
                                className="w-full"
                                isLoading={isLoading}
                                disabled={!token}
                            >
                                Ativar conta
                            </Button>
                        </form>
                    </>
                )}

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

export default CustomerActivationPage;
