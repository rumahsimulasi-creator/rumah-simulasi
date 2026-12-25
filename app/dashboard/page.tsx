'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '../utils/supabase'

const METODE_BAYAR = [
  { nama: 'QRIS', nomor: 'Scan QRIS untuk melakukan pembayaran' },
  { nama: 'BNI', nomor: '2008792833 A.N M.IQBAL' },
  { nama: 'SeaBank', nomor: '901658813886 a.n. M. IQBAL' },
  { nama: 'Gopay', nomor: '085178921611 an M.IQBAL' },
  { nama: 'Dana', nomor: '085178921611 M.Iqbal' },
]

const NOMOR_WA_ADMIN = '6285179821611'

export default function DashboardPage() {
  const [paketList, setPaketList] = useState<any[]>([])
  const [ebookList, setEbookList] = useState<any[]>([])
  const [pembelianList, setPembelianList] = useState<any[]>([])
  const [pembelianEbookList, setPembelianEbookList] = useState<any[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [pembayaranAktif, setPembayaranAktif] = useState<any>(null)
  const [metodeDipilih, setMetodeDipilih] = useState<any>(null)
  const [jenisPembayaran, setJenisPembayaran] = useState<'paket' | 'ebook' | 'bundling'>('paket')
  const [bundlingList, setBundlingList] = useState<any[]>([])
  const [pembelianBundlingList, setPembelianBundlingList] = useState<any[]>([])
  const [namaPembeli, setNamaPembeli] = useState('')
  const [emailPembeli, setEmailPembeli] = useState('')
  const [noHpPembeli, setNoHpPembeli] = useState('')
  const [showPendaftaranModal, setShowPendaftaranModal] = useState(false)
  const [paketPendaftaran, setPaketPendaftaran] = useState<any>(null)
  const router = useRouter()

  const fetchData = async () => {
    // PAKET
    const { data: paketData } = await supabase.from('paket').select('*').order('id', { ascending: true })
    if (paketData) setPaketList(paketData)

    // EBOOK
    const { data: ebookData } = await supabase.from('ebook').select('*').order('id', { ascending: true })
    if (ebookData) setEbookList(ebookData)

    // BUNDLING
    const { data: bundlingData, error: bundlingError } = await supabase.from('paket_bundling').select('*')
    if (bundlingError) {
      console.error('Gagal mengambil paket bundling:', bundlingError)
      setBundlingList([])
    } else if (bundlingData) {
      const bundlingDenganIsi = await Promise.all(
        bundlingData.map(async (bundling) => {
          const { data: isiData } = await supabase.from('bundling_isi').select('paket_id, paket(nama)').eq('bundling_id', bundling.id)
          return { ...bundling, isi: isiData || [] }
        })
      )
      bundlingDenganIsi.sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0
        return aTime - bTime
      })
      setBundlingList(bundlingDenganIsi)
    }

    const { data: userData } = await supabase.auth.getUser()
    const uid = userData.user?.id ?? null
    setUserId(uid)

    if (uid) {
      const { data: pembelianData } = await supabase.from('pembelian').select('*').eq('user_id', uid)
      if (pembelianData) setPembelianList(pembelianData)
      const { data: pembelianEbookData } = await supabase.from('pembelian_ebook').select('*').eq('user_id', uid)
      if (pembelianEbookData) setPembelianEbookList(pembelianEbookData)
      const { data: pembelianBundlingData } = await supabase.from('pembelian_bundling').select('*').eq('user_id', uid)
      if (pembelianBundlingData) setPembelianBundlingList(pembelianBundlingData)
    } else {
      setPembelianBundlingList([])
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const isiDataPembeli = async () => {
    const { data: userData } = await supabase.auth.getUser()
    if (userData.user) {
      setNamaPembeli(userData.user.user_metadata?.nama || userData.user.user_metadata?.name || '')
      setEmailPembeli(userData.user.email || '')
    } else {
      setNamaPembeli('')
      setEmailPembeli('')
    }
  }

  const handleBeli = async (paketId: string) => {
    const paket = paketList.find((item) => item.id === paketId)
    if (!paket) return
    setJenisPembayaran('paket')
    setPembayaranAktif(paket)
    setMetodeDipilih(null)
    setNoHpPembeli('')
    await isiDataPembeli()
  }

  const handleBeliEbook = async (ebookId: string) => {
    const ebook = ebookList.find((item) => item.id === ebookId)
    if (!ebook) return
    setJenisPembayaran('ebook')
    setPembayaranAktif(ebook)
    setMetodeDipilih(null)
    setNoHpPembeli('')
    await isiDataPembeli()
  }

  const handleBeliBundling = async (bundlingId: string) => {
    const bundling = bundlingList.find((item) => item.id === bundlingId)
    if (!bundling) return
    setJenisPembayaran('bundling')
    setPembayaranAktif(bundling)
    setMetodeDipilih(null)
  }

  const tutupPembayaran = () => {
    setPembayaranAktif(null)
    setMetodeDipilih(null)
    setNamaPembeli('')
    setEmailPembeli('')
    setNoHpPembeli('')
  }

  const tutupPendaftaran = () => {
    setShowPendaftaranModal(false)
    setPaketPendaftaran(null)
  }

  const bukaWa = (pesan: string) => {
    window.open(`https://wa.me/${NOMOR_WA_ADMIN}?text=${encodeURIComponent(pesan)}`, '_blank', 'noopener,noreferrer')
  }

  const handleSudahBayar = async (pembelianId: string) => {
    if (!noHpPembeli.trim()) { alert('Silakan isi No HP terlebih dahulu.'); return }
    if (!namaPembeli.trim()) { alert('Silakan isi Nama terlebih dahulu.'); return }
    if (!emailPembeli.trim()) { alert('Silakan isi Email terlebih dahulu.'); return }
    if (!metodeDipilih) { alert('Silakan pilih metode pembayaran terlebih dahulu.'); return }
    if (!pembayaranAktif) return

    const namaProduk = jenisPembayaran === 'ebook' ? pembayaranAktif.judul : pembayaranAktif.nama
    const jenisProduk = jenisPembayaran === 'ebook' ? 'Ebook' : jenisPembayaran === 'bundling' ? 'Bundling' : 'Paket'
    const harga = Number(pembayaranAktif.harga || 0).toLocaleString('id-ID')

    bukaWa(`Halo admin, saya ingin membeli ${jenisProduk}.\n\nNama: ${namaPembeli}\nNo HP: ${noHpPembeli}\nEmail: ${emailPembeli}\n\n${jenisProduk}: ${namaProduk}\nHarga: Rp${harga}\nMetode Pembayaran: ${metodeDipilih.nama}\n\nMohon diarahkan untuk proses pembelian selanjutnya. Terima kasih.`)
    tutupPembayaran()
  }

  const getPembelian = (paketId: string) => pembelianList.find((p) => p.paket_id === paketId)
  const getPembelianEbook = (ebookId: string) => pembelianEbookList.find((p) => p.ebook_id === ebookId)
  const getPembelianBundling = (bundlingId: string) => pembelianBundlingList.find((p) => p.bundling_id === bundlingId)

  const handleCobaGratis = () => {
    if (userId) {
      document.getElementById('daftar-paket')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      router.push('/register')
    }
  }

  const handleMulaiUjian = async (paketId: string) => {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) {
      alert('Anda harus login terlebih dahulu untuk mengerjakan soal.')
      router.push('/login')
      return
    }
    router.push(`/ujian?paket=${paketId}`)
  }

  const bukaPendaftaran = (paket: any) => {
    bukaWa(`Halo admin, saya ingin mendaftar paket gratis.\n\nNama Paket: ${paket.nama}\n\nSaya ingin mendapatkan informasi mengenai syarat dan proses pendaftaran paket tersebut. Mohon diarahkan untuk proses selanjutnya. Terima kasih.`)
  }

  const konfirmasiSyaratTerpenuhi = async () => {
    if (!paketPendaftaran) return
    bukaWa(`Halo admin, saya sudah memenuhi syarat pendaftaran.\n\nNama Paket: ${paketPendaftaran.nama}\n\nMohon diarahkan untuk proses selanjutnya. Terima kasih.`)
    tutupPendaftaran()
  }

  const linkWhatsappAdmin = (paket: any) => {
    const pesan = `Halo admin, saya sudah melakukan syarat pendaftaran untuk paket "${paket.nama}", saya mau konfirmasi.`
    return `https://wa.me/${NOMOR_WA_ADMIN}?text=${encodeURIComponent(pesan)}`
  }

  return (
    <div className="overflow-hidden bg-white">

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#E8EAED]">
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-6 py-20 sm:py-28 lg:grid-cols-2 lg:px-8">
          <div className="animate-[fadeUp_.7s_ease-out]">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#1E4E9C]/20 bg-white px-4 py-2 text-xs font-bold text-[#1E4E9C] shadow-sm">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#1E4E9C]" />
              Platform Simulasi & Belajar
            </span>
            <h1 className="mt-6 max-w-3xl text-4xl font-black leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Simulasikan Tesmu,
              <span className="block text-[#1E4E9C]">Raih Cita-Citamu</span>
            </h1>
            <p className="mt-7 max-w-xl text-base font-medium leading-8 text-[#555B66] sm:text-lg">
              Sukses ujian seleksi dari simulasi terbaik di sini. Rumah Simulasi adalah platform simulasi ujian berbasis web CAT yang menghadirkan latihan, tryout, bank soal, pembahasan, hingga ebook pembelajaran dalam satu tempat.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <button onClick={handleCobaGratis} className="rounded-xl bg-[#1E4E9C] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-slate-300 transition duration-300 hover:-translate-y-1 hover:bg-[#173E7D] hover:shadow-xl">
                Coba Gratis Sekarang
              </button>
              <a href="#daftar-paket" className="rounded-xl border border-[#1E4E9C]/25 bg-white px-7 py-3.5 text-sm font-extrabold text-slate-700 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#1E4E9C] hover:text-[#1E4E9C]">
                Lihat Semua Paket
              </a>
            </div>
            <div className="mt-12 grid max-w-xl grid-cols-2 gap-4 sm:flex sm:gap-0">
              <div className="sm:pr-10">
                <p className="text-3xl font-black text-[#1E4E9C]">50+</p>
                <p className="mt-1 text-sm font-semibold text-[#555B66]">Paket Tryout/Simulasi</p>
              </div>
              <div className="border-l border-[#1E4E9C]/20 pl-6 sm:pl-10">
                <p className="text-3xl font-black text-[#1E4E9C]">2024</p>
                <p className="mt-1 text-sm font-semibold text-[#555B66]">Mulai berkembang</p>
              </div>
            </div>
          </div>

          <div className="relative flex justify-center lg:justify-end">
            <div className="relative rounded-[2rem] border border-white bg-white p-8 shadow-2xl shadow-slate-300 transition duration-500 hover:-translate-y-3">
              <img src="/logo.png" alt="Rumah Simulasi" className="relative mx-auto w-full max-w-sm drop-shadow-xl" />
              <div className="absolute -left-5 top-14 rounded-2xl border border-[#E8EAED] bg-white px-4 py-3 shadow-xl transition duration-300 hover:-translate-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Latihan</p>
                <p className="mt-1 text-sm font-black text-slate-800">Terarah</p>
              </div>
              <div className="absolute -right-5 bottom-14 rounded-2xl border border-[#E8EAED] bg-white px-4 py-3 shadow-xl transition duration-300 hover:-translate-y-2">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Hasil</p>
                <p className="mt-1 text-sm font-black text-[#1E4E9C]">Terukur</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BUNDLING */}
      {bundlingList.length > 0 && (
        <section className="relative overflow-hidden bg-white py-20 sm:py-24">
          <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto mb-14 max-w-3xl text-center">
              <span className="inline-block rounded-full border border-[#1E4E9C]/20 bg-[#E8EAED] px-4 py-1.5 text-xs font-bold text-[#1E4E9C]">Pilihan Hemat</span>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Paket Bundling</h2>
              <p className="mt-3 text-sm leading-7 text-[#555B66] sm:text-base">Dapatkan beberapa paket simulasi dalam satu bundling dengan harga lebih hemat.</p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {bundlingList.map((bundling) => {
                const pembelian = getPembelianBundling(bundling.id)
                const status = pembelian ? pembelian.status : 'belum_beli'
                return (
                  <div key={`bundling-${bundling.id}`} className="group relative mx-auto flex w-full max-w-sm flex-col overflow-hidden rounded-3xl border-2 border-[#1E4E9C] bg-white p-6 shadow-sm transition duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-slate-200">
                    <div className="relative flex h-full flex-col">
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#1E4E9C] px-3 py-1 text-[10px] font-extrabold tracking-wide text-white">BUNDLING</span>
                      </div>
                      <h3 className="mt-5 text-lg font-black text-slate-900">{bundling.nama}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#555B66]">{bundling.deskripsi}</p>
                      <div className="mt-5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Paket di dalamnya</p>
                        <ul className="mt-2 space-y-1">
                          {bundling.isi?.map((item: any) => (
                            <li key={`${bundling.id}-${item.paket_id}`} className="text-sm leading-6 text-[#555B66]">• {item.paket?.nama}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="mt-5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Harga</p>
                        <p className="mt-1 text-xl font-black text-slate-900">Rp{Number(bundling.harga).toLocaleString('id-ID')}</p>
                      </div>
                      <div className="my-5 border-t border-dashed border-slate-200" />
                      {status === 'lunas' ? (
                        <button disabled className="w-full rounded-xl bg-[#E8EAED] px-4 py-3 text-sm font-extrabold text-[#1E4E9C]">Sudah Dimiliki</button>
                      ) : status === 'menunggu_konfirmasi' ? (
                        <button disabled className="w-full cursor-not-allowed rounded-xl bg-[#E8EAED] px-4 py-3 text-sm font-bold text-slate-400">Menunggu Konfirmasi</button>
                      ) : (
                        <button onClick={() => handleBeliBundling(bundling.id)} className="flex w-full items-center justify-between rounded-xl bg-[#1E4E9C] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#173E7D]">
                          Beli Bundling
                          <span className="text-lg">→</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-12 flex justify-center">
              <Link href="/paket" className="group flex items-center gap-3 rounded-xl border border-[#1E4E9C]/25 bg-white px-7 py-3.5 text-sm font-extrabold text-[#1E4E9C] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#1E4E9C] hover:shadow-md">
                Lihat Semua Paket
                <span className="transition duration-300 group-hover:translate-x-1">→</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* PAKET */}
      <section id="daftar-paket" className="relative bg-white py-20 sm:py-24">
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <span className="inline-block rounded-full border border-[#1E4E9C]/20 bg-[#E8EAED] px-4 py-1.5 text-xs font-bold text-[#1E4E9C]">Persiapkan Dirimu</span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">Simulasi Terbaru</h2>
            <p className="mt-3 text-sm leading-7 text-[#555B66] sm:text-base">Simulasi terbaru Rumah Simulasi siap kamu ikuti untuk menguji kesiapanmu sebelum menghadapi ujian sebenarnya.</p>
          </div>

          {paketList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-[#E8EAED] px-6 py-20 text-center">
              <p className="font-medium text-slate-400">Belum ada paket.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paketList.slice(0, 9).map((paket) => {
                const gratis = Number(paket.harga) === 0
                const pembelian = getPembelian(paket.id)
                const status = gratis
                  ? (paket.butuh_pendaftaran ? (pembelian ? pembelian.status : 'belum_daftar') : 'gratis')
                  : pembelian ? pembelian.status : 'belum_beli'

                return (
                  <div key={paket.id} className="group relative mx-auto w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition duration-500 hover:-translate-y-2 hover:border-[#1E4E9C]/40 hover:shadow-2xl hover:shadow-slate-200">
                    <div className="relative">
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#E8EAED] px-3 py-1 text-[10px] font-extrabold tracking-wide text-[#1E4E9C]">TRY OUT</span>
                        {gratis && <span className="rounded-full bg-[#1E4E9C] px-3 py-1 text-[10px] font-extrabold tracking-wide text-white">GRATIS</span>}
                      </div>
                      <h3 className="mt-5 text-lg font-black text-slate-900">{paket.nama}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#555B66]">{paket.deskripsi}</p>
                      <div className="mt-5 flex items-center gap-3 rounded-xl bg-[#E8EAED] p-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm">⏱</span>
                        <div>
                          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Durasi</p>
                          <p className="text-sm font-bold text-slate-700">{paket.waktu_menit} menit</p>
                        </div>
                      </div>
                      <div className="mt-5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Harga</p>
                        <p className="mt-1 text-xl font-black text-slate-900">{gratis ? 'Gratis' : `Rp${Number(paket.harga).toLocaleString('id-ID')}`}</p>
                      </div>
                      <div className="my-5 border-t border-dashed border-slate-200" />

                      {status === 'gratis' || status === 'lunas' ? (
                        <button onClick={() => handleMulaiUjian(paket.id)} className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-sm font-extrabold text-[#1E4E9C] transition duration-300 hover:px-2">
                          Mulai Ujian
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8EAED] transition duration-300 group-hover:translate-x-1">→</span>
                        </button>
                      ) : status === 'belum_daftar' ? (
                        <button onClick={() => bukaPendaftaran(paket)} className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-sm font-extrabold text-[#1E4E9C] transition duration-300 hover:px-2">
                          Daftar
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8EAED] transition duration-300 group-hover:translate-x-1">→</span>
                        </button>
                      ) : status === 'belum_bayar' ? (
                        <button onClick={() => handleBeli(paket.id)} className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-sm font-extrabold text-[#1E4E9C] transition duration-300 hover:px-2">
                          Bayar Sekarang
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8EAED] transition duration-300 group-hover:translate-x-1">→</span>
                        </button>
                      ) : status === 'menunggu_konfirmasi' ? (
                        <div className="space-y-2">
                          <button disabled className="w-full cursor-not-allowed rounded-xl bg-[#E8EAED] px-4 py-3 text-sm font-bold text-slate-400">Menunggu Konfirmasi</button>
                          <a href={linkWhatsappAdmin(paket)} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1E4E9C]/25 bg-white px-4 py-2.5 text-xs font-extrabold text-[#1E4E9C] transition hover:bg-[#E8EAED]">
                            Hubungi Admin
                          </a>
                        </div>
                      ) : (
                        <button onClick={() => handleBeli(paket.id)} className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-sm font-extrabold text-[#1E4E9C] transition duration-300 hover:px-2">
                          Beli
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8EAED] transition duration-300 group-hover:translate-x-1">→</span>
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {paketList.length > 9 && (
            <div className="mt-12 flex justify-center">
              <Link href="/paket" className="group flex items-center gap-3 rounded-xl bg-[#1E4E9C] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-slate-200 transition duration-300 hover:-translate-y-1 hover:bg-[#173E7D] hover:shadow-xl">
                Lihat Lebih Lengkap
                <span className="transition duration-300 group-hover:translate-x-1">→</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* EBOOK */}
      <section className="relative overflow-hidden bg-[#E8EAED] py-20 sm:py-24">
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mb-14 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="inline-block rounded-full border border-[#1E4E9C]/20 bg-white px-4 py-1.5 text-xs font-bold text-[#1E4E9C]">Materi Belajar</span>
              <h2 className="mt-4 text-3xl font-black text-slate-900 sm:text-4xl">Ebook Pilihan</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[#555B66] sm:text-base">Lengkapi persiapanmu dengan ebook yang bisa membantu memahami materi dan meningkatkan kemampuanmu.</p>
            </div>
            <Link href="/ebook" className="group flex shrink-0 items-center gap-2 rounded-xl border border-[#1E4E9C]/25 bg-white px-5 py-3 text-sm font-extrabold text-[#1E4E9C] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#1E4E9C] hover:shadow-md">
              Lihat Semua Ebook
              <span className="transition group-hover:translate-x-1">→</span>
            </Link>
          </div>

          {ebookList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center">
              <p className="font-medium text-slate-400">Belum ada ebook.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ebookList.slice(0, 3).map((ebook) => {
                const pembelian = getPembelianEbook(ebook.id)
                const status = pembelian ? pembelian.status : 'belum_beli'
                return (
                  <div key={ebook.id} className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-500 hover:-translate-y-2 hover:border-[#1E4E9C]/40 hover:shadow-2xl hover:shadow-slate-300">
                    <div className="relative flex h-64 items-center justify-center overflow-hidden bg-[#1E4E9C] p-7">
                      {ebook.sampul_gambar ? (
                        <img src={ebook.sampul_gambar} alt={ebook.judul} className="relative h-52 w-36 rounded-lg object-cover shadow-2xl transition duration-500 group-hover:scale-105 group-hover:-rotate-2" />
                      ) : (
                        <div className="relative flex h-52 w-36 items-center justify-center rounded-lg bg-white shadow-xl">
                          <span className="px-4 text-center text-xs font-black text-[#1E4E9C]">{ebook.judul}</span>
                        </div>
                      )}
                    </div>
                    <div className="p-6">
                      <span className="rounded-full bg-[#E8EAED] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#1E4E9C]">Ebook</span>
                      <h3 className="mt-4 line-clamp-2 text-lg font-black text-slate-900">{ebook.judul}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-[#555B66]">{ebook.deskripsi}</p>
                      <div className="mt-5 flex items-end justify-between gap-4">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Harga</p>
                          <p className="mt-1 text-lg font-black text-slate-900">Rp{Number(ebook.harga).toLocaleString('id-ID')}</p>
                        </div>
                        {status === 'lunas' ? (
                          <a href={ebook.link_drive} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#1E4E9C] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#173E7D]">Buka Ebook</a>
                        ) : status === 'menunggu_konfirmasi' ? (
                          <span className="rounded-xl bg-[#E8EAED] px-4 py-2.5 text-xs font-bold text-slate-400">Menunggu</span>
                        ) : status === 'belum_bayar' ? (
                          <button onClick={() => { setJenisPembayaran('ebook'); setPembayaranAktif(pembelian); setMetodeDipilih(null) }} className="rounded-xl bg-[#1E4E9C] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#173E7D]">Bayar</button>
                        ) : (
                          <button onClick={() => handleBeliEbook(ebook.id)} className="rounded-xl bg-[#1E4E9C] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#173E7D]">Beli</button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="mt-12 flex justify-center">
            <Link href="/ebook" className="group flex items-center gap-3 rounded-xl border border-[#1E4E9C]/25 bg-white px-7 py-3.5 text-sm font-extrabold text-[#1E4E9C] shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#1E4E9C] hover:shadow-md">
              Lihat Semua Ebook
              <span className="transition duration-300 group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* KEUNGGULAN */}
      <section className="relative overflow-hidden bg-white py-20 sm:py-28">
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full border border-[#1E4E9C]/20 bg-[#E8EAED] px-4 py-1.5 text-xs font-bold text-[#1E4E9C]">Kenapa Rumah Simulasi?</span>
            <h2 className="mt-5 text-3xl font-black leading-tight text-slate-900 sm:text-4xl">Latihan Jadi Lebih Terarah dan Terukur</h2>
            <p className="mt-4 text-sm leading-7 text-[#555B66] sm:text-base">Semua yang kamu butuhkan untuk mempersiapkan ujian dikumpulkan dalam satu platform.</p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { nomor: '1', title: 'Hasil Try Out Lengkap', text: 'Skor total dan rincian hasil pengerjaan membantu kamu mengetahui bagian yang masih perlu diperbaiki.' },
              { nomor: '2', title: 'Soal Terarah', text: 'Bank soal disusun berdasarkan kategori dan materi sehingga latihan menjadi lebih terstruktur.' },
              { nomor: '3', title: 'Simulasi CAT', text: 'Timer, navigasi soal, dan pengalaman pengerjaan dibuat menyerupai ujian berbasis komputer.' },
              { nomor: '4', title: 'Ranking Peserta', text: 'Bandingkan hasil try out dengan peserta lain dan lihat posisi hasilmu.' },
            ].map((item) => (
              <div key={item.nomor} className="group rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition duration-500 hover:-translate-y-2 hover:border-[#1E4E9C]/40 hover:shadow-xl hover:shadow-slate-200">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1E4E9C] text-sm font-black text-white shadow-lg shadow-slate-200 transition duration-500 group-hover:rotate-6 group-hover:scale-110">{item.nomor}</span>
                <h3 className="mt-6 text-base font-black text-slate-900">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#555B66]">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-20 flex flex-wrap items-start justify-center gap-8 lg:flex-nowrap">
            <div className="w-64 flex-shrink-0 -rotate-2 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl transition duration-500 hover:z-10 hover:-translate-y-4 hover:rotate-0">
              <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3">
                {[1, 2, 3].map((n) => <span key={n} className="h-2.5 w-2.5 rounded-full bg-slate-300" />)}
              </div>
              <div className="bg-[#1E4E9C] px-5 py-7 text-center">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white">Skor Total</p>
                <p className="mt-2 text-5xl font-black text-white">385</p>
              </div>
              <div className="grid grid-cols-3 divide-x divide-slate-100">
                {[['TWK', '120'], ['TIU', '145'], ['TKP', '120']].map(([label, value]) => (
                  <div key={label} className="px-2 py-4 text-center">
                    <p className="text-[9px] font-bold text-slate-400">{label}</p>
                    <p className="mt-1 text-sm font-black text-slate-900">{value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-64 flex-shrink-0 rotate-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl transition duration-500 hover:z-10 hover:-translate-y-4 hover:rotate-0 lg:mt-10">
              <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3">
                {[1, 2, 3].map((n) => <span key={n} className="h-2.5 w-2.5 rounded-full bg-slate-300" />)}
              </div>
              <div className="space-y-3 p-5">
                <span className="inline-block rounded-full bg-[#E8EAED] px-3 py-1 text-[10px] font-bold text-[#1E4E9C]">Sesuai Kisi-Kisi</span>
                <p className="text-xs leading-6 text-[#555B66]">Pancasila sebagai dasar negara memiliki kedudukan sebagai sumber dari segala sumber hukum...</p>
                {['A. Norma dasar', 'B. Ideologi terbuka', 'C. Dasar hukum'].map((text) => (
                  <div key={text} className="rounded-lg border border-slate-200 px-3 py-2 text-[11px] text-[#555B66] transition hover:border-[#1E4E9C]/30 hover:bg-[#E8EAED]">{text}</div>
                ))}
              </div>
            </div>

            <div className="w-64 flex-shrink-0 rotate-1 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl transition duration-500 hover:z-10 hover:-translate-y-4 hover:rotate-0">
              <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3">
                {[1, 2, 3].map((n) => <span key={n} className="h-2.5 w-2.5 rounded-full bg-slate-300" />)}
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <span className="text-[10px] font-bold text-[#555B66]">Sisa Waktu</span>
                <span className="rounded-lg bg-[#E8EAED] px-3 py-1 text-xs font-black text-[#1E4E9C]">28:45</span>
              </div>
              <div className="grid grid-cols-4 gap-2 p-5">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div key={i} className={`flex h-7 items-center justify-center rounded-lg text-[10px] font-bold ${i < 5 ? 'bg-[#1E4E9C] text-white' : i === 5 ? 'border-2 border-[#1E4E9C] text-[#1E4E9C]' : 'bg-[#E8EAED] text-slate-400'}`}>{i + 1}</div>
                ))}
              </div>
            </div>

            <div className="w-64 flex-shrink-0 -rotate-2 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl transition duration-500 hover:z-10 hover:-translate-y-4 hover:rotate-0 lg:mt-10">
              <div className="flex items-center gap-1.5 border-b border-slate-100 px-4 py-3">
                {[1, 2, 3].map((n) => <span key={n} className="h-2.5 w-2.5 rounded-full bg-slate-300" />)}
              </div>
              <div className="divide-y divide-slate-100">
                {[['1', 'Ahmad F.', '465'], ['2', 'Siti R.', '452'], ['12', 'Kamu', '385']].map(([rank, name, score], index) => (
                  <div key={rank} className={`flex items-center justify-between px-5 py-4 ${index === 2 ? 'bg-[#E8EAED]' : ''}`}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-black ${index === 2 ? 'bg-[#1E4E9C] text-white' : 'bg-[#E8EAED] text-[#1E4E9C]'}`}>{rank}</span>
                      <span className={`text-xs ${index === 2 ? 'font-black text-[#1E4E9C]' : 'text-slate-700'}`}>{name}</span>
                    </div>
                    <span className={`text-xs font-black ${index === 2 ? 'text-[#1E4E9C]' : 'text-slate-900'}`}>{score}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION TAMBAHAN */}
      <section className="relative overflow-hidden bg-[#E8EAED] py-20 sm:py-24">
        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-block rounded-full border border-[#1E4E9C]/20 bg-white px-4 py-1.5 text-xs font-bold text-[#1E4E9C]">Belajar Lebih Konsisten</span>
              <h2 className="mt-5 text-3xl font-black leading-tight text-slate-900 sm:text-4xl">Bukan Sekadar Mengerjakan Soal</h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-[#555B66] sm:text-base">Gunakan hasil latihan untuk mengetahui kemampuanmu, pelajari pembahasannya, kemudian ulangi materi yang masih belum dikuasai.</p>
              <div className="mt-8 space-y-4">
                {['Kerjakan soal dengan sistem simulasi.', 'Lihat hasil dan perkembangan latihan.', 'Pelajari pembahasan setiap soal.', 'Gunakan ebook sebagai materi tambahan.'].map((text) => (
                  <div key={text} className="flex items-center gap-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1E4E9C] text-xs font-black text-white">✓</span>
                    <p className="text-sm font-semibold text-slate-700">{text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="rounded-[2rem] border border-white bg-white p-7 shadow-2xl shadow-slate-300">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Progress Latihan</p>
                    <p className="mt-1 text-2xl font-black text-slate-900">78%</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8EAED] text-xl">📈</div>
                </div>
                <div className="mt-6 h-3 overflow-hidden rounded-full bg-[#E8EAED]">
                  <div className="h-full w-[78%] rounded-full bg-[#1E4E9C]" />
                </div>
                <div className="mt-7 grid grid-cols-3 gap-3">
                  {[['Latihan', '24'], ['Soal', '720'], ['Rata-rata', '82']].map(([label, value]) => (
                    <div key={label} className="rounded-2xl bg-[#E8EAED] p-4">
                      <p className="text-[9px] font-bold uppercase text-[#555B66]">{label}</p>
                      <p className="mt-1 text-xl font-black text-[#1E4E9C]">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-[#1E4E9C] py-20 sm:py-24">
        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <span className="inline-block rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-white">Siap Mulai?</span>
          <h2 className="mt-5 text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">Persiapkan Dirimu Mulai Hari Ini</h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">Jangan tunggu sampai hari ujian. Mulai latihan, ukur kemampuanmu, dan tingkatkan kesiapanmu bersama Rumah Simulasi.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <button onClick={handleCobaGratis} className="rounded-xl bg-white px-7 py-3.5 text-sm font-extrabold text-[#1E4E9C] shadow-xl transition duration-300 hover:-translate-y-1 hover:shadow-2xl">Mulai Latihan Gratis</button>
            <Link href="/ebook" className="rounded-xl border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-extrabold text-white transition duration-300 hover:-translate-y-1 hover:bg-white/20">Lihat Ebook</Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/20 bg-[#1E4E9C] text-white">
        <div className="mx-auto max-w-7xl px-6 py-14 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <Link href="/dashboard" className="inline-flex items-center gap-3">
                <img src="/logo.png" alt="Rumah Simulasi" className="h-11 w-11 rounded-xl bg-white object-contain" />
                <span className="text-xl font-black">Rumah Simulasi</span>
              </Link>
              <p className="mt-5 max-w-md text-sm leading-7 text-white/75">Platform simulasi dan pembelajaran untuk membantu kamu mempersiapkan diri menghadapi berbagai jenis ujian seleksi.</p>
            </div>
            {[
              { judul: 'Menu', link: [['/dashboard', 'Dashboard'], ['/paket', 'Paket Simulasi'], ['/ebook', 'Ebook'], ['/ranking', 'Ranking']] },
              { judul: 'Akun', link: [['/login', 'Login'], ['/register', 'Daftar'], ['/paket-saya', 'Paket Saya']] },
            ].map((grup) => (
              <div key={grup.judul}>
                <h3 className="text-sm font-black">{grup.judul}</h3>
                <div className="mt-5 space-y-3">
                  {grup.link.map(([href, teks]) => (
                    <Link key={href} href={href} className="block text-sm text-white/75 transition hover:text-white">{teks}</Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-12 border-t border-white/20 pt-7">
            <div className="flex flex-col gap-3 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
              <p>© 2026 Rumah Simulasi. Semua hak dilindungi.</p>
              <p>Belajar. Berlatih. Siap menghadapi ujian.</p>
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL PEMBAYARAN */}
      {pembayaranAktif && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 px-4 py-6" onClick={(e) => { if (e.target === e.currentTarget) tutupPembayaran() }}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <div className="mb-6">
              <span className="inline-block rounded-full bg-[#E8EAED] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1E4E9C]">Pembayaran</span>
              <h3 className="mt-3 text-xl font-black text-slate-900">{jenisPembayaran === 'ebook' ? pembayaranAktif.judul : pembayaranAktif.nama}</h3>
              <p className="mt-2 text-sm leading-6 text-[#555B66]">Silakan isi data pembelian terlebih dahulu.</p>
            </div>
            <div className="rounded-2xl bg-[#E8EAED] p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#1E4E9C]">Total Pembayaran</p>
              <p className="mt-1 text-2xl font-black text-slate-900">Rp{Number(pembayaranAktif.harga || 0).toLocaleString('id-ID')}</p>
            </div>
            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">No HP</label>
                <input type="tel" value={noHpPembeli} onChange={(e) => setNoHpPembeli(e.target.value)} placeholder="Masukkan nomor HP" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1E4E9C] focus:ring-2 focus:ring-[#1E4E9C]/10" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Nama</label>
                <input type="text" value={namaPembeli} onChange={(e) => setNamaPembeli(e.target.value)} placeholder="Masukkan nama" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1E4E9C] focus:ring-2 focus:ring-[#1E4E9C]/10" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Email</label>
                <input type="email" value={emailPembeli} onChange={(e) => setEmailPembeli(e.target.value)} placeholder="Masukkan email" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1E4E9C] focus:ring-2 focus:ring-[#1E4E9C]/10" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-extrabold text-slate-700">Metode Pembayaran</label>
                <select value={metodeDipilih?.nama || ''} onChange={(e) => setMetodeDipilih(METODE_BAYAR.find((m) => m.nama === e.target.value) || null)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-[#1E4E9C] focus:ring-2 focus:ring-[#1E4E9C]/10">
                  <option value="">Pilih metode pembayaran</option>
                  {METODE_BAYAR.map((m) => <option key={m.nama} value={m.nama}>{m.nama}</option>)}
                </select>
              </div>
            </div>

            {metodeDipilih && (
              <>
                <div className="mt-5 rounded-2xl border border-slate-200 bg-[#E8EAED] p-5">
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#555B66]">{metodeDipilih.nama}</p>
                  <p className="mt-3 break-words text-sm font-black leading-7 text-slate-800">{metodeDipilih.nomor}</p>
                </div>
                {metodeDipilih.nama === 'QRIS' && (
                  <div className="mt-5 flex justify-center rounded-2xl border border-slate-200 bg-white p-5">
                    <img src="/Qris.jpg" alt="QRIS Pembayaran" className="h-64 w-64 rounded-xl object-contain" />
                  </div>
                )}
              </>
            )}

            <button onClick={() => handleSudahBayar(pembayaranAktif.id)} className="mt-5 w-full rounded-xl bg-[#1E4E9C] px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-slate-200 transition duration-300 hover:-translate-y-0.5 hover:bg-[#173E7D]">Pesan</button>
            <button onClick={tutupPembayaran} className="mt-2 w-full rounded-xl px-4 py-3 text-sm font-bold text-[#555B66] transition hover:bg-[#E8EAED]">Tutup</button>
          </div>
        </div>
      )}

      {/* MODAL PENDAFTARAN */}
      {showPendaftaranModal && paketPendaftaran && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 px-4 py-6" onClick={(e) => { if (e.target === e.currentTarget) tutupPendaftaran() }}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
            <span className="inline-block rounded-full bg-[#E8EAED] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#1E4E9C]">Syarat Pendaftaran</span>
            <h3 className="mt-3 text-xl font-black text-slate-900">{paketPendaftaran.nama}</h3>
            <div className="mt-5 rounded-2xl border border-[#1E4E9C]/20 bg-[#E8EAED] p-5">
              <p className="text-sm font-extrabold text-[#1E4E9C]">Syarat yang harus dipenuhi:</p>
              <p className="mt-2 whitespace-pre-line text-sm font-medium leading-6 text-[#555B66]">{paketPendaftaran.syarat_pendaftaran || 'Tidak ada syarat khusus.'}</p>
            </div>
            <button onClick={konfirmasiSyaratTerpenuhi} className="mt-5 w-full rounded-xl bg-[#1E4E9C] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#173E7D]">Saya Sudah Memenuhi Syarat</button>
            <button onClick={tutupPendaftaran} className="mt-2 w-full rounded-xl px-4 py-3 text-sm font-bold text-[#555B66] transition hover:bg-[#E8EAED]">Batal</button>
          </div>
        </div>
      )}
    </div>
  )
}