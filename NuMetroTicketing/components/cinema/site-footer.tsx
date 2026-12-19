export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="font-display text-lg font-bold uppercase tracking-tight text-foreground">
              Nu Metro <span className="text-primary">Maputo</span>
            </p>
            <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Protótipo de Demonstração
            </span>
          </div>
          <p>Maputo Shopping Centre · Av. da Marginal, Maputo</p>
        </div>
        <div className="flex flex-col gap-1 sm:text-right">
          <p>Pagamentos: M-Pesa · e-Mola · VISA / Mastercard</p>
          <p>Bilheteira aberta todos os dias, 10:00 – 23:00</p>
        </div>
      </div>
    </footer>
  )
}
