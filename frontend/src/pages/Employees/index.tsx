import { useCallback, useEffect, useState } from 'react';
import Card from '../../components/ui/Card';
import {
    getEmployees,
    updateEmployeeStatus,
} from '../../services/employees';
import type { Employee } from '../../types/employees';
import CreateEmployeeForm from './components/CreateEmployesForm';
import EditEmployeeForm from './components/EditEmployeeForm';

function EmployeesPage() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

    const [isUpdatingStatus, setIsUpdatingStatus] = useState<number | null>(null);
    const [statusError, setStatusError] = useState<string | null>(null);

    const loadEmployees = useCallback(async () => {
        try {
            const data = await getEmployees();

            setError(null);
            setEmployees(data);
        } catch {
            setError('Não foi possível carregar os funcionários.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        getEmployees()
            .then((data) => {
                if (isMounted) {
                    setError(null);
                    setEmployees(data);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setError('Não foi possível carregar os funcionários.');
                }
            })
            .finally(() => {
                if (isMounted) {
                    setIsLoading(false);
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const handleToggleStatus = async (employee: Employee) => {
        const newStatus = !employee.active;

        if (!newStatus) {
            const confirmed = window.confirm(
                `Tens a certeza de que pretendes desativar ${employee.name}?`
            );

            if (!confirmed) return;
        }

        try {
            setStatusError(null);
            setIsUpdatingStatus(employee.id);

            await updateEmployeeStatus(employee.id, newStatus);

            await loadEmployees();
        } catch {
            setStatusError('Não foi possível atualizar o estado do funcionário.');
        } finally {
            setIsUpdatingStatus(null);
        }
    };

    const filteredEmployees = employees.filter((employee) => {
        const search = searchTerm.toLowerCase().trim();

        return (
            employee.name.toLowerCase().includes(search) ||
            employee.email.toLowerCase().includes(search) ||
            employee.role.toLowerCase().includes(search)
        );
    });

    const activeEmployees = employees.filter((employee) => employee.active).length;
    const inactiveEmployees = employees.filter((employee) => !employee.active).length;
    const administrators = employees.filter((employee) => employee.role === 'ADMIN').length;

    return (
        <div className="p-8">
            <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-text-main">
                        Funcionários
                    </h1>

                    <p className="mt-2 text-sm text-text-muted">
                        Consulte e acompanhe os funcionários da lavandaria.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary/90"
                >
                    + Novo funcionário
                </button>
            </header>

            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                <Card className="p-5">
                    <p className="text-sm text-text-muted">Funcionários ativos</p>
                    <p className="mt-2 text-2xl font-bold text-green-700">
                        {activeEmployees}
                    </p>
                </Card>

                <Card className="p-5">
                    <p className="text-sm text-text-muted">Funcionários inativos</p>
                    <p className="mt-2 text-2xl font-bold text-gray-600">
                        {inactiveEmployees}
                    </p>
                </Card>

                <Card className="p-5">
                    <p className="text-sm text-text-muted">Administradores</p>
                    <p className="mt-2 text-2xl font-bold text-primary">
                        {administrators}
                    </p>
                </Card>
            </div>

            {statusError && (
                <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
                    {statusError}
                </p>
            )}

            <Card className="overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="font-semibold text-text-main">
                            Lista de funcionários
                        </h2>

                        <p className="mt-1 text-sm text-text-muted">
                            {filteredEmployees.length} funcionários encontrados
                        </p>
                    </div>

                    <input
                        type="search"
                        placeholder="Pesquisar funcionário..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 sm:w-64"
                    />
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-text-muted">
                            <tr>
                                <th className="px-5 py-4 font-medium">Funcionário</th>
                                <th className="px-5 py-4 font-medium">Email</th>
                                <th className="px-5 py-4 font-medium">Cargo</th>
                                <th className="px-5 py-4 font-medium">Estado</th>
                                <th className="px-5 py-4 font-medium">Data de registo</th>
                                <th className="px-5 py-4 text-right font-medium">Ações</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={6} className="p-6 text-center text-text-muted">
                                        A carregar funcionários...
                                    </td>
                                </tr>
                            ) : error ? (
                                <tr>
                                    <td colSpan={6} className="p-6 text-center text-red-600">
                                        {error}
                                    </td>
                                </tr>
                            ) : filteredEmployees.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="p-6 text-center text-text-muted">
                                        {searchTerm
                                            ? 'Nenhum funcionário corresponde à pesquisa.'
                                            : 'Ainda não existem funcionários.'}
                                    </td>
                                </tr>
                            ) : (
                                filteredEmployees.map((employee) => (
                                    <tr key={employee.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4 font-medium text-text-main">
                                            {employee.name}
                                        </td>

                                        <td className="px-5 py-4 text-text-muted">
                                            {employee.email}
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                    employee.role === 'ADMIN'
                                                        ? 'bg-primary/10 text-primary'
                                                        : 'bg-gray-100 text-gray-700'
                                                }`}
                                            >
                                                {employee.role === 'ADMIN'
                                                    ? 'Administrador'
                                                    : 'Funcionário'}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                    employee.active
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-red-100 text-red-800'
                                                }`}
                                            >
                                                {employee.active ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4 text-text-muted">
                                            {new Date(employee.createdAt).toLocaleDateString('pt-PT')}
                                        </td>

                                        <td className="px-5 py-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedEmployee(employee)}
                                                className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-text-main transition hover:bg-gray-100"
                                            >
                                                Editar
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => handleToggleStatus(employee)}
                                                disabled={isUpdatingStatus === employee.id}
                                                className={`ml-2 rounded-md border px-3 py-1.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                                    employee.active
                                                        ? 'border-red-200 text-red-700 hover:bg-red-50'
                                                        : 'border-green-200 text-green-700 hover:bg-green-50'
                                                }`}
                                            >
                                                {isUpdatingStatus === employee.id
                                                    ? 'A atualizar...'
                                                    : employee.active
                                                        ? 'Desativar'
                                                        : 'Ativar'}
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {isCreateModalOpen && (
                <CreateEmployeeForm
                    onClose={() => setIsCreateModalOpen(false)}
                    onCreated={loadEmployees}
                />
            )}

            {selectedEmployee && (
                <EditEmployeeForm
                    employee={selectedEmployee}
                    onClose={() => setSelectedEmployee(null)}
                    onUpdated={loadEmployees}
                />
            )}
        </div>
    );
}

export default EmployeesPage;