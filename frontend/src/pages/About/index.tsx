import { Link } from 'react-router-dom';

function AboutPage() {
  return (
    <div>
      <section className="bg-secondary">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Sobre nós
          </p>

          <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight text-text-main sm:text-5xl">
            Cuidar de cada peça é cuidar de quem confia em nós.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-7 text-text-muted">
            A LavandariaPro nasce com o objetivo de tornar o cuidado
            da roupa mais simples, organizado e conveniente.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold text-text-main">
            A nossa missão
          </h2>

          <p className="mt-4 leading-7 text-text-muted">
            Oferecer soluções de lavandaria com atenção ao detalhe,
            valorizando a qualidade do serviço e a satisfação de cada cliente.
          </p>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-text-main">
            O nosso compromisso
          </h2>

          <p className="mt-4 leading-7 text-text-muted">
            Procuramos proporcionar uma experiência simples e transparente,
            desde a escolha do serviço até à entrega das peças.
          </p>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-6 py-16 text-center">
          <h2 className="text-2xl font-bold text-text-main">
            Conheça os nossos serviços
          </h2>

          <p className="mx-auto mt-3 max-w-xl text-text-muted">
            Descubra as soluções disponíveis para cuidar das suas peças.
          </p>

          <Link
            to="/servicos"
            className="mt-7 inline-block rounded-md bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Consultar serviços
          </Link>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;