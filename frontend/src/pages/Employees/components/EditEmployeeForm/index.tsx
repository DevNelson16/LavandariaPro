import { useState } from 'react';
import { updateEmployee } from '../../../../services/employees';
import type { Employee, UpdateEmployeeData } from '../../../../types/employees';

interface EditEmployeeFormProps {
    employee: Employee;
    onClose: () => void;
    onUpdated: () => void;
}

function EditEmployeeForm({
    employee,
    onClose,
    onUpdated,
}: EditEmployeeFormProps) {
    const [formData, setFormData] = useState({
        name: employee.name,
        email: employee.email,
        password: '',
        role: employee.role,
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function handleChange(
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!formData.name.trim()) {
            setError('O nome do funcionário é obrigatório.');
            return;
        }

        if (!formData.email.trim()) {
            setError('O email do funcionário é obrigatório.');
            return;
        }

        setError(null);
        setIsSubmitting(true);

        const data: UpdateEmployeeData = {
            name: formData.name.trim(),
            email: formData.email.trim(),
            role: formData.role,
        };

        if (formData.password.trim() && formData.password.length < 8) {
            setError('A nova palavra-passe deve ter pelo menos 8 caracteres.');
            return;
        }

        if (formData.password.trim()) {
            data.password = formData.password;
        }

        try {
            await updateEmployee(employee.id, data);
            onUpdated();
            onClose();
        } catch {
            setError(
                'Não foi possível atualizar o funcionário. Verifica os dados e tenta novamente.',
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-text-main">
                        Editar funcionário
                    </h2>

                    <p className="mt-1 text-sm text-text-muted">
                        Atualiza os dados do funcionário.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-text-main">
                            Nome completo
                        </label>

                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            maxLength={100}
                            required
                            className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-text-main">
                            Email
                        </label>

                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-text-main">
                            Nova palavra-passe
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            minLength={8}
                            placeholder="Deixa vazio para manter a atual"
                            className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                    </div>

                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-text-main">
                            Cargo
                        </label>

                        <select
                            name="role"
                            value={formData.role}
                            onChange={handleChange}
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                        >
                            <option value="EMPLOYEE">Funcionário</option>
                            <option value="ADMIN">Administrador</option>
                        </select>
                    </div>

                    {error && (
                        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSubmitting}
                            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-text-main hover:bg-gray-50"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isSubmitting ? 'A guardar...' : 'Guardar alterações'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default EditEmployeeForm;