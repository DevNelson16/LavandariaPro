function ContactPage() {
  return (
    <div>
      <section className="bg-secondary">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Contactos
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight text-text-main sm:text-5xl">
            Estamos aqui para ajudar.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-7 text-text-muted">
            Tem alguma dúvida sobre os nossos serviços ou pretende obter
            mais informações? Entre em contacto connosco.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-6 py-20 md:grid-cols-2">
        <div className="rounded-card border border-gray-200 bg-white p-8">
          <h2 className="text-xl font-semibold text-text-main">
            Informações de contacto
          </h2>

          <div className="mt-8 space-y-6">
            <div>
              <p className="text-sm font-semibold text-text-main">Telefone</p>
              <p className="mt-1 text-sm text-text-muted">
                Informação a definir
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-text-main">Email</p>
              <p className="mt-1 text-sm text-text-muted">
                Informação a definir
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-text-main">Localização</p>
              <p className="mt-1 text-sm text-text-muted">
                Informação a definir
              </p>
            </div>

            <div>
              <p className="text-sm font-semibold text-text-main">Horário</p>
              <p className="mt-1 text-sm text-text-muted">
                Informação a definir
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-card border border-gray-200 bg-white p-8">
          <h2 className="text-xl font-semibold text-text-main">
            Fale connosco
          </h2>

          <p className="mt-4 text-sm leading-6 text-text-muted">
            Estamos disponíveis para esclarecer dúvidas e ajudar a encontrar
            o serviço mais adequado às suas necessidades.
          </p>

          <p className="mt-6 rounded-lg bg-secondary p-4 text-sm leading-6 text-text-muted">
            Os nossos canais de contacto serão disponibilizados aqui.
          </p>
        </div>
      </section>
    </div>
  );
}

export default ContactPage;