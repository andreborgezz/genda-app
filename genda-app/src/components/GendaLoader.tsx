import gendaLogo from '../assets/genda-logo-horizontal-dots.svg';

export function GendaLoader({ message = 'Carregando...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9FF] gap-4 px-4">
      <div className="relative flex items-center justify-center">
        <span
          className="absolute w-16 h-16 rounded-full bg-[#DBEAFE] animate-ping opacity-40"
          aria-hidden="true"
        />
        <div className="relative px-5 py-3 rounded-2xl bg-white border border-[#DBEAFE] shadow-sm">
          <img src={gendaLogo} alt="Genda" className="h-7 animate-pulse" />
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] animate-bounce [animation-delay:-0.3s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] animate-bounce [animation-delay:-0.15s]" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8] animate-bounce" />
      </div>
      <p className="text-xs font-medium text-[#5A6B82]">{message}</p>
    </div>
  );
}
