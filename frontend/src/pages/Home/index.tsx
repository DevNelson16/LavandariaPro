import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-secondary">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-24 lg:grid-cols-2 lg:py-32">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-primary">
              LavandariaPro
            </p>

            <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight text-text-main sm:text-5xl lg:text-6xl">
              Cuidamos da sua roupa. Você aproveita o seu tempo.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-text-muted">
              Soluções de lavandaria pensadas para cuidar das suas peças
              com atenção, qualidade e profissionalismo.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/servicos"
                className="rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                Conhecer serviços
              </Link>

              <Link
                to="/contactos"
                className="rounded-md border border-primary px-6 py-3 text-sm font-semibold text-primary transition hover:bg-primary/5"
              >
                Fale connosco
              </Link>
            </div>
          </div>

          <div className="flex min-h-80 items-center justify-center rounded-card border border-gray-200 bg-white p-10">
            <div className="max-w-sm text-center">
              <span className="text-6xl">✦</span>

              <h2 className="mt-5 text-2xl font-bold text-primary">
                LavandariaPro
              </h2>

              <p className="mt-3 text-sm leading-6 text-text-muted">
                Cuidado e atenção em cada peça.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Apresentação */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            O nosso compromisso
          </p>

          <h2 className="mt-4 text-3xl font-bold tracking-tight text-text-main">
            Mais cuidado para aquilo que é importante para si.
          </h2>

          <p className="mt-5 text-base leading-7 text-text-muted">
            Cada peça merece atenção. Na LavandariaPro, queremos tornar
            o cuidado da sua roupa mais simples, prático e conveniente.
          </p>
        </div>
      </section>

      {/* Serviços */}
      <section className="bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-16 sm:flex-row">
          <div>
            <h2 className="text-2xl font-bold text-text-main">
              Descubra os nossos serviços
            </h2>

            <p className="mt-2 text-sm text-text-muted">
              Conheça as soluções disponíveis e os respetivos preços.
            </p>
          </div>

          <Link
            to="/servicos"
            className="shrink-0 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Ver todos os serviços
          </Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;