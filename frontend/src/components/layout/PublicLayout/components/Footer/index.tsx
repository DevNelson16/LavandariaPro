const currentYear = new Date().getFullYear();
function Footer() {

    return (
        <footer className="border-t border-gray-200 bg-white">
            <div className="mx-auto max-w-7xl px-6 py-8">
                <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                    <div>
                        <h2 className="text-lg font-bold text-primary">
                            LavandariaPro
                        </h2>

                        <p className="mt-1 text-sm text-text-muted">
                            Cuidamos das suas peças com atenção.
                        </p>
                    </div>

                    <p className="text-xs text-text-muted">
                        © {currentYear} LavandariaPro. Todos os direitos reservados.
                    </p>
                </div>
            </div>
        </footer>
    );
}

export default Footer;