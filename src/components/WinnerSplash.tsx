import { FC } from 'react';

interface WinnerSplashProps {
  winner: 'green' | 'blue';
  winnerName: string;
  winReason: string | null;
  onClose: () => void;
  onCorrect?: () => void;
  onConfirm?: () => void;
  canCorrect?: boolean;
}

export const WinnerSplash: FC<WinnerSplashProps> = ({ winner, winnerName, winReason, onClose, onCorrect, onConfirm, canCorrect }) => {
  const pending = Boolean(onConfirm);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-labelledby="winner-heading">
    <div className={`w-full max-w-2xl rounded-2xl border border-white/20 p-8 text-center text-white shadow-2xl ${winner === 'green' ? 'bg-kurash-green' : 'bg-kurash-blue'}`}>
      <p className="text-lg uppercase tracking-widest mb-4">{pending ? 'Menunggu pengesahan hasil' : 'Hasil disahkan'}</p>
      <h1 id="winner-heading" className="font-display text-4xl md:text-6xl font-bold break-words">{winnerName}</h1>
      {winReason && <p className="text-2xl font-bold mt-4">{winReason}</p>}
      {pending ? <>
        <p className="mt-6 text-white/90">Skor dan sisa waktu tetap tersimpan selama hasil belum disahkan. Timer dijeda sampai Anda melanjutkan.</p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <button autoFocus disabled={!canCorrect} onClick={onCorrect} className="border-2 border-white rounded-lg px-6 py-3 font-bold disabled:opacity-40">Ubah skor</button>
          <button onClick={onConfirm} className="bg-white text-gray-900 rounded-lg px-6 py-3 font-bold">Sahkan hasil</button>
        </div>
      </> : <button autoFocus onClick={onClose} className="mt-8 border-2 border-white rounded-lg px-6 py-3 font-bold">Tutup</button>}
    </div>
  </div>;
};
