import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { useEffect, useState } from 'react';
import ImageDropzone from './ImageDropzone';

export default function ArticleEditor({value, onChange, error, onBusyChange, disabled = false}: {value: string; onChange: (html: string) => void; error?: string; onBusyChange: (busy: boolean) => void; disabled?: boolean}) {
    const [linkOpen, setLinkOpen] = useState(false);
    const [link, setLink] = useState('');
    const [linkError, setLinkError] = useState('');
    const [alt, setAlt] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState('');
    const [imageOpen, setImageOpen] = useState(false);
    const [tableOpen, setTableOpen] = useState(false);
    const [tableRows, setTableRows] = useState('3');
    const [tableColumns, setTableColumns] = useState('3');
    const [tableHeader, setTableHeader] = useState(true);
    const [tableError, setTableError] = useState('');
    const editor = useEditor({extensions: [StarterKit.configure({heading: {levels: [2, 3]}, link: {openOnClick: false}}), Image, TableKit.configure({ table: { resizable: false, cellMinWidth: 100 } })], content: value,
        shouldRerenderOnTransaction: true, editorProps: {attributes: {role: 'textbox', 'aria-label': 'Isi artikel', 'aria-multiline': 'true', class: 'article-prose'}},
        onUpdate: ({editor}) => onChange(editor.getHTML()),
    });
    useEffect(() => {
        if (editor && value !== editor.getHTML()) editor.commands.setContent(value, { emitUpdate: false });
    }, [editor, value]);
    useEffect(() => { editor?.setEditable(!disabled && !uploading); }, [editor, disabled, uploading]);
    useEffect(() => {
        editor?.view.dom.setAttribute('aria-invalid', String(Boolean(error)));
        editor?.view.dom.setAttribute('aria-describedby', error ? 'article-content-error' : 'article-content-help');
    }, [editor, error]);
    if (!editor) return <p>Memuat editor…</p>;
    const action = (label: string, icon: string, run: () => void, active = false, unavailable = false) => <button type="button" className={`btn btn-sm ${active ? 'btn-secondary' : 'btn-light'}`} title={label} aria-label={label} aria-pressed={active} disabled={disabled || uploading || unavailable} onClick={run}><i className={`bi bi-${icon}`} aria-hidden="true" /></button>;
    const upload = async (image: File) => {
        if (disabled || uploading) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024) {
            setUploadError('Pilih gambar JPG, PNG, atau WebP dengan ukuran maksimal 5 MB.');
            return;
        }
        setUploading(true); onBusyChange(true); setUploadError('');
        try {
            const body = new FormData(); body.append('image', image);
            const token = document.cookie.split('; ').find(item => item.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=');
            const response = await fetch('/admin/articles/images', {method: 'POST', body, credentials: 'same-origin', headers: {'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest', ...(token ? {'X-XSRF-TOKEN': decodeURIComponent(token)} : {})}});
            if ([401, 419].includes(response.status) || response.redirected) throw new Error('Sesi login berakhir. Salin tulisan Anda sebelum memuat ulang halaman dan masuk kembali.');
            if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Server belum dapat menerima gambar. Silakan coba lagi.');
            const data = await response.json();
            if (!response.ok) throw new Error(data.errors?.image?.[0] ?? 'Gambar gagal diunggah. Silakan coba lagi.');
            if (typeof data.url !== 'string' || !data.url.startsWith('/storage/')) throw new Error('Alamat gambar tidak valid. Silakan unggah kembali.');
            if (!editor.isDestroyed) {
                editor.chain().focus().setImage({src: data.url, alt}).run();
                setAlt(''); setImageOpen(false);
            }
        } catch (error) { setUploadError(error instanceof Error ? error.message : 'Gambar gagal diunggah.'); }
        finally { setUploading(false); onBusyChange(false); }
    };
    const insertTable = () => {
        const rows = Number(tableRows);
        const cols = Number(tableColumns);
        if (!Number.isInteger(rows) || rows < 1 || rows > 20 || !Number.isInteger(cols) || cols < 1 || cols > 10) {
            setTableError('Gunakan 1–20 baris dan 1–10 kolom.');
            return;
        }
        if (editor.chain().focus().insertTable({ rows, cols, withHeaderRow: tableHeader }).run()) {
            setTableError(''); setTableOpen(false);
        }
    };
    const applyLink = () => {
        const href = link.trim();
        try {
            const url = new URL(href);
            if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) throw new Error();
            editor.chain().focus().extendMarkRange('link').setLink({href}).run();
            setLinkError(''); setLinkOpen(false);
        } catch { setLinkError('Masukkan tautan lengkap dengan https:// atau mailto:.'); }
    };
    return <div className="mb-3"><span className="form-label d-block" id="article-content-label">Isi artikel <span className="text-danger">*</span></span><div className={`article-editor${error ? ' border-danger' : ''}`}>
        <div className="article-toolbar" role="toolbar" aria-label="Format artikel">
            {action('Paragraf', 'paragraph', () => {editor.chain().focus().setParagraph().run();}, editor.isActive('paragraph'))}
            {action('Heading 2', 'type-h2', () => {editor.chain().focus().toggleHeading({level: 2}).run();}, editor.isActive('heading', {level: 2}))}
            {action('Heading 3', 'type-h3', () => {editor.chain().focus().toggleHeading({level: 3}).run();}, editor.isActive('heading', {level: 3}))}
            {action('Tebal', 'type-bold', () => {editor.chain().focus().toggleBold().run();}, editor.isActive('bold'))}
            {action('Miring', 'type-italic', () => {editor.chain().focus().toggleItalic().run();}, editor.isActive('italic'))}
            {action('Garis bawah', 'type-underline', () => {editor.chain().focus().toggleUnderline().run();}, editor.isActive('underline'))}
            {action('Daftar poin', 'list-ul', () => {editor.chain().focus().toggleBulletList().run();}, editor.isActive('bulletList'))}
            {action('Daftar nomor', 'list-ol', () => {editor.chain().focus().toggleOrderedList().run();}, editor.isActive('orderedList'))}
            {action('Kutipan', 'quote', () => {editor.chain().focus().toggleBlockquote().run();}, editor.isActive('blockquote'))}
            {action('Tautan', 'link-45deg', () => {setLink(editor.getAttributes('link').href ?? ''); setLinkError(''); setLinkOpen(!linkOpen);}, editor.isActive('link'))}
            <button type="button" className={`btn btn-sm ${tableOpen ? 'btn-secondary' : 'btn-light'}`} disabled={disabled || uploading} aria-expanded={tableOpen} aria-controls="article-table-options" onClick={() => {setTableOpen(!tableOpen); setImageOpen(false); setLinkOpen(false);}}><i className="bi bi-table me-1" aria-hidden="true" />Sisipkan tabel</button>
            <button type="button" className={`btn btn-sm ${imageOpen ? 'btn-secondary' : 'btn-light'}`} disabled={disabled || uploading} aria-expanded={imageOpen} aria-controls="article-image-options" onClick={() => {setImageOpen(!imageOpen); setTableOpen(false); setLinkOpen(false); if (editor.isActive('image')) setAlt(editor.getAttributes('image').alt ?? '');}}><i className="bi bi-image me-1" aria-hidden="true" />Sisipkan gambar</button>
            {action('Batalkan', 'arrow-counterclockwise', () => {editor.chain().focus().undo().run();}, false, !editor.can().undo())}
            {action('Ulangi', 'arrow-clockwise', () => {editor.chain().focus().redo().run();}, false, !editor.can().redo())}
        </div>
        {tableOpen && <div className="article-editor-options" id="article-table-options" role="group" aria-label="Sisipkan tabel" onKeyDown={event => {if (event.key === 'Enter' && event.target instanceof HTMLInputElement && event.target.type === 'number') {event.preventDefault(); insertTable();}}}>
            <label htmlFor="article-table-rows" className="small">Baris<input id="article-table-rows" className="form-control form-control-sm" type="number" min="1" max="20" value={tableRows} onChange={event => setTableRows(event.target.value)} /></label>
            <label htmlFor="article-table-columns" className="small">Kolom<input id="article-table-columns" className="form-control form-control-sm" type="number" min="1" max="10" value={tableColumns} onChange={event => setTableColumns(event.target.value)} /></label>
            <label className="small d-flex align-items-center gap-2"><input type="checkbox" className="form-check-input mt-0" checked={tableHeader} onChange={event => setTableHeader(event.target.checked)} />Baris pertama sebagai judul</label>
            <button type="button" className="btn btn-sm btn-primary" disabled={disabled || uploading} onClick={insertTable}>Masukkan tabel</button>
            <button type="button" className="btn btn-sm btn-light" onClick={() => {setTableOpen(false); editor.commands.focus();}}>Batal</button>
            {tableError && <p className="text-danger small mb-0 w-100" role="alert">{tableError}</p>}
        </div>}
        {editor.isActive('table') && <div className="article-editor-options" role="group" aria-label="Pengaturan tabel">
            <span className="small text-secondary">Tabel</span>
            <button type="button" className="btn btn-sm btn-outline-secondary" disabled={disabled || uploading} onClick={() => editor.chain().focus().addRowAfter().run()}>Tambah baris</button>
            <button type="button" className="btn btn-sm btn-outline-secondary" disabled={disabled || uploading} onClick={() => editor.chain().focus().addColumnAfter().run()}>Tambah kolom</button>
            <button type="button" className="btn btn-sm btn-outline-secondary" disabled={disabled || uploading} onClick={() => editor.chain().focus().deleteRow().run()}>Hapus baris</button>
            <button type="button" className="btn btn-sm btn-outline-secondary" disabled={disabled || uploading} onClick={() => editor.chain().focus().deleteColumn().run()}>Hapus kolom</button>
            <button type="button" className="btn btn-sm btn-outline-secondary" disabled={disabled || uploading} onClick={() => editor.chain().focus().toggleHeaderRow().run()}>Ubah baris judul</button>
            <button type="button" className="btn btn-sm btn-outline-danger" disabled={disabled || uploading} onClick={() => editor.chain().focus().deleteTable().run()}>Hapus tabel</button>
        </div>}
        {linkOpen && <div className="article-editor-options"><label htmlFor="article-link" className="small">URL tautan</label><input id="article-link" className="form-control" type="url" placeholder="https://…" value={link} aria-invalid={Boolean(linkError)} aria-describedby={linkError ? 'article-link-error' : undefined} onChange={event => setLink(event.target.value)} onKeyDown={event => {if (event.key === 'Enter') {event.preventDefault(); applyLink();} if (event.key === 'Escape') {event.preventDefault(); setLinkOpen(false); editor.commands.focus();}}} /><button type="button" className="btn btn-sm btn-outline-secondary" onClick={applyLink}>Terapkan</button><button type="button" className="btn btn-sm btn-light" onClick={() => {editor.chain().focus().unsetLink().run(); setLinkOpen(false);}}>Hapus tautan</button><button type="button" className="btn btn-sm btn-light" onClick={() => {setLinkOpen(false); editor.commands.focus();}}>Batal</button>{linkError && <p id="article-link-error" className="text-danger small mb-0 w-100" role="alert">{linkError}</p>}</div>}
        {imageOpen && <div className="article-editor-options" id="article-image-options" role="group" aria-label="Sisipkan gambar"><label className="small" htmlFor="inline-alt">Teks alternatif gambar</label><input className="form-control form-control-sm" id="inline-alt" value={alt} disabled={uploading} onKeyDown={event => {if (event.key === 'Enter') event.preventDefault();}} onChange={event => setAlt(event.target.value)} placeholder="Deskripsikan gambar sebelum mengunggah" />
            {editor.isActive('image') && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={disabled || uploading} onClick={() => {editor.chain().focus().updateAttributes('image', {alt}).run(); setImageOpen(false);}}>Perbarui teks alternatif</button>}
            <ImageDropzone label={uploading ? 'Mengunggah gambar…' : 'Unggah gambar untuk disisipkan'} onSelect={upload} onError={setUploadError} error={uploadError} disabled={disabled || uploading} />
            <button type="button" className="btn btn-sm btn-light" disabled={uploading} onClick={() => {setImageOpen(false); editor.commands.focus();}}>Tutup</button>
        </div>}
        <EditorContent editor={editor} />
    </div>{error && <p id="article-content-error" className="text-danger small mt-2" role="alert">{error}</p>}<p id="article-content-help" className="form-text">{editor.getText().trim().split(/\s+/).filter(Boolean).length} kata · Gambar JPG, PNG, atau WebP, maksimal 5 MB.</p></div>;
}
