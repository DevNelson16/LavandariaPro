import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../../context/Auth/useAuth';

function CustomerLayout() {
    const { customer, signOut } = useAuth();

    function handleSignOut() {
        signOut();
    }

    return (
        <div className="min-h-screen bg-background">
            <header className="border-b border-gray-200 bg-white">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                    <Link to="/cliente/dashboard" className="text-xl font-bold text-primary">
                        LavandariaPro
                    </Link>

                    <div className="flex items-center gap-4">
                        <span className="text-sm text-text-main">
                            {customer?.name}
                        </span>

                        <button
                            type="button"
                            onClick={handleSignOut}
                            className="rounded-md border border-gray-200 px-4 py-2 text-sm font-medium text-text-main transition hover:bg-gray-50"
                        >
                            Terminar sessão
                        </button>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-6 py-8">
                <Outlet />
            </main>
        </div>
    );
}

export default CustomerLayout;