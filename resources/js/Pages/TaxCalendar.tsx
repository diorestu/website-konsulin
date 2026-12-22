import { useMemo, useState } from 'react';
import PageShell from '../Components/PageShell';
import PageBanner from '../Components/PageBanner';

const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const weekdayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const taxDeadlines = [
    { day: 10, title: 'Pembayaran PPh Pasal 4 ayat (2), 15, 21, dan 23', category: 'PPh Masa', note: 'Umumnya dibayar paling lambat tanggal 10 bulan berikutnya.' },
    { day: 15, title: 'Pembayaran PPh Pasal 25', category: 'Angsuran PPh', note: 'Angsuran pajak penghasilan bulanan.' },
    { day: 20, title: 'Pelaporan SPT Masa PPh', category: 'Pelaporan', note: 'Batas pelaporan untuk jenis SPT Masa terkait.' },
    { day: 30, title: 'Pelaporan SPT Masa PPN', category: 'PPN', note: 'Batas umum pelaporan SPT Masa PPN.' },
];

export default function TaxCalendar() {
    const today = new Date();
    const [year, setYear] = useState(today.getFullYear());
    const [month, setMonth] = useState(today.getMonth());
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const monthDeadlines = useMemo(() => taxDeadlines.map(deadline => ({ ...deadline, day: Math.min(deadline.day, daysInMonth) })), [daysInMonth]);
    const deadlinesByDay = new Map(monthDeadlines.map(deadline => [deadline.day, deadline]));

    const moveMonth = (offset: number) => {
        const next = new Date(year, month + offset, 1);
        setYear(next.getFullYear());
        setMonth(next.getMonth());
    };

    return <PageShell title="Kalender Pajak" description="Lihat pengingat tenggat rutin pembayaran dan pelaporan pajak." pageHeader={<PageBanner title="Kalender Pajak" />}>
        <section className="tax-calendar-section section-pad">
            <div className="container">
                <div className="tax-calendar-intro">
                    <div><p className="tax-calendar-eyebrow">PENGINGAT KEWAJIBAN</p><h2>Rencanakan kewajiban pajak Anda</h2><p>Kalender ini merangkum tenggat rutin bulanan. Jenis pajak dan tanggal jatuh tempo dapat berbeda sesuai kondisi wajib pajak.</p></div>
                    <p className="tax-calendar-note"><strong>Perhatian</strong><br />Tanggal dapat bergeser apabila jatuh pada hari libur atau terdapat ketentuan terbaru. Pastikan kembali melalui kanal resmi Direktorat Jenderal Pajak.</p>
                </div>
                <div className="tax-calendar-layout">
                    <section className="tax-calendar-card" aria-label={`Kalender ${monthNames[month]} ${year}`}>
                        <div className="tax-calendar-toolbar"><button type="button" className="tax-calendar-arrow" onClick={() => moveMonth(-1)} aria-label="Bulan sebelumnya">←</button><h2>{monthNames[month]} {year}</h2><button type="button" className="tax-calendar-arrow" onClick={() => moveMonth(1)} aria-label="Bulan berikutnya">→</button><button type="button" className="tax-calendar-today" onClick={() => { setYear(today.getFullYear()); setMonth(today.getMonth()); }}>Hari ini</button></div>
                        <div className="tax-calendar-grid" role="grid" aria-label={`${monthNames[month]} ${year}`}>
                            {weekdayNames.map(day => <span className="tax-calendar-weekday" role="columnheader" key={day}>{day}</span>)}
                            {Array.from({ length: firstWeekday }, (_, index) => <span className="tax-calendar-empty" role="gridcell" key={`empty-${index}`} />)}
                            {Array.from({ length: daysInMonth }, (_, index) => {
                                const day = index + 1;
                                const deadline = deadlinesByDay.get(day);
                                const isToday = year === today.getFullYear() && month === today.getMonth() && day === today.getDate();
                                return <div className={`tax-calendar-day${deadline ? ' has-deadline' : ''}${isToday ? ' is-today' : ''}`} role="gridcell" aria-label={`${day} ${monthNames[month]}${deadline ? `, ${deadline.title}` : ''}`} key={day}><span>{day}</span>{deadline && <i aria-hidden="true" />}</div>;
                            })}
                        </div>
                        <div className="tax-calendar-legend"><span><i />Pengingat tenggat</span></div>
                    </section>
                    <aside className="tax-deadline-list" aria-label={`Pengingat ${monthNames[month]} ${year}`}><p className="tax-calendar-eyebrow">TENGGAT BULANAN</p><h2>{monthNames[month]}</h2>{monthDeadlines.map(deadline => <article className="tax-deadline-item" key={deadline.day}><time dateTime={`${year}-${String(month + 1).padStart(2, '0')}-${String(deadline.day).padStart(2, '0')}`}><strong>{String(deadline.day).padStart(2, '0')}</strong><span>{monthNames[month].slice(0, 3)}</span></time><div><span className="tax-deadline-category">{deadline.category}</span><h3>{deadline.title}</h3><p>{deadline.note}</p></div></article>)}</aside>
                </div>
            </div>
        </section>
    </PageShell>;
}
