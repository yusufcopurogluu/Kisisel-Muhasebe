// İşlemleri localStorage'da saklama
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
// Düzenleme sırasında hangi işlemin güncellendiğini tutar
let editingId = null;

// Sayfa yüklendiğinde
document.addEventListener('DOMContentLoaded', function() {
    // Bugünün tarihini varsayılan olarak ayarla
    document.getElementById('date').valueAsDate = new Date();
    
    // Form submit olayı
    document.getElementById('transactionForm').addEventListener('submit', addTransaction);
    // Ay filtresi
    const monthFilterEl = document.getElementById('monthFilter');
    if (monthFilterEl) {
        monthFilterEl.addEventListener('change', function() {
            displayTransactions();
            updateSummary();
        });
        // Varsayılan: mevcut ayı seç
        monthFilterEl.value = 'all';
    }
    // Yıl filtresi: seçenekleri doldur
    const yearFilterEl = document.getElementById('yearFilter');
    if (yearFilterEl) {
        const currentYear = new Date().getFullYear();
        // Son 5 yıl + gelecek yıl (esneklik için); ayrıca 'Tümü' seçeneği kaldı
        const startYear = currentYear - 5;
        for (let y = startYear; y <= currentYear + 1; y++) {
            const opt = document.createElement('option');
            opt.value = String(y);
            opt.textContent = String(y);
            yearFilterEl.appendChild(opt);
        }
        yearFilterEl.addEventListener('change', function() {
            displayTransactions();
            updateSummary();
        });
        yearFilterEl.value = String(currentYear);
    }
    
    // Export butonları
    document.getElementById('exportPDF').addEventListener('click', exportToPDF);
    document.getElementById('exportExcel').addEventListener('click', exportToExcel);
    
    // Mevcut işlemleri göster
    displayTransactions();
    updateSummary();
});

// İşlem ekleme
function addTransaction(e) {
    e.preventDefault();
    
    const type = document.getElementById('type').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const description = document.getElementById('description').value;
    const date = document.getElementById('date').value;
    
    if (isNaN(amount) || description.trim() === '' || date.trim() === '') {
        alert('Lütfen tüm alanları doğru doldurun.');
        return;
    }

    // Eğer düzenleme modundaysak, mevcut işlemi güncelle
    if (editingId) {
        const idx = transactions.findIndex(t => t.id === editingId);
        if (idx !== -1) {
            transactions[idx].type = type;
            transactions[idx].amount = amount;
            transactions[idx].description = description;
            transactions[idx].date = date;
            saveTransactions();
            editingId = null;
            document.querySelector('#transactionForm button[type="submit"]').textContent = 'Ekle';
            displayTransactions();
            updateSummary();
            document.getElementById('transactionForm').reset();
            document.getElementById('date').valueAsDate = new Date();
        }
        return;
    }
    
    const transaction = {
        id: Date.now(),
        type: type,
        amount: amount,
        description: description,
        date: date
    };
    
    transactions.push(transaction);
    saveTransactions();
    displayTransactions();
    updateSummary();
    
    // Formu temizle
    document.getElementById('transactionForm').reset();
    document.getElementById('date').valueAsDate = new Date();
}

// İşlem silme
function deleteTransaction(id) {
    if (confirm('Bu işlemi silmek istediğinize emin misiniz?')) {
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions();
        displayTransactions();
        updateSummary();
        // Eğer silinen işlem düzenleme modundaysa, düzenlemeyi iptal et
        if (editingId === id) {
            editingId = null;
            document.querySelector('#transactionForm button[type="submit"]').textContent = 'Ekle';
            document.getElementById('transactionForm').reset();
            document.getElementById('date').valueAsDate = new Date();
        }
    }
}

// İşlemleri localStorage'a kaydetme
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// İşlemleri gösterme
function displayTransactions() {
    const list = document.getElementById('transactionsList');
    
    if (transactions.length === 0) {
        list.innerHTML = '<p class="empty-message">Henüz işlem eklenmedi.</p>';
        return;
    }
    
    // Ay ve yıl filtresi değerlerini al
    const monthFilterEl = document.getElementById('monthFilter');
    const monthFilter = monthFilterEl ? monthFilterEl.value : 'all';
    const yearFilterEl = document.getElementById('yearFilter');
    const yearFilter = yearFilterEl ? yearFilterEl.value : 'all';

    // Tarihe göre sırala (en yeni önce)
    let sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

    // Filtreleme: hem ay hem yıl seçimine göre
    sortedTransactions = sortedTransactions.filter(t => {
        const d = new Date(t.date);
        const monthMatch = (monthFilter === 'all') || (d.getMonth() === parseInt(monthFilter, 10));
        const yearMatch = (yearFilter === 'all') || (d.getFullYear() === parseInt(yearFilter, 10));
        return monthMatch && yearMatch;
    });
    
    list.innerHTML = sortedTransactions.map(transaction => {
        const date = new Date(transaction.date).toLocaleDateString('tr-TR');
        const amountFormatted = transaction.amount.toFixed(2);
        const typeLabel = transaction.type === 'gelir' ? 'Gelir' : 'Gider';
        const typeIcon = transaction.type === 'gelir' ? '➕' : '➖';
        
        return `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-info">
                    <h4>${typeIcon} ${typeLabel} - ${transaction.description}</h4>
                    <p>📅 ${date}</p>
                </div>
                <div class="transaction-amount">
                    ${transaction.type === 'gelir' ? '+' : '-'}${amountFormatted} ₺
                </div>
                <div>
                    <button class="btn-edit" onclick="editTransaction(${transaction.id})">✏️ Düzenle</button>
                    <button class="btn-delete" onclick="deleteTransaction(${transaction.id})">🗑️ Sil</button>
                </div>
            </div>
        `;
    }).join('');
}

// Düzenleme işlemini başlatır: formu doldurur ve submit butonunu "Güncelle" yapar
function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (!transaction) return;
    editingId = id;
    document.getElementById('type').value = transaction.type;
    document.getElementById('amount').value = transaction.amount;
    document.getElementById('description').value = transaction.description;
    document.getElementById('date').value = transaction.date;
    document.querySelector('#transactionForm button[type="submit"]').textContent = 'Güncelle';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Özet güncelleme
function updateSummary() {
    // Ay filtresi olan özet hesaplama
    // Ay filtresi olan özet hesaplama
    const monthFilterEl = document.getElementById('monthFilter');
    const monthFilter = monthFilterEl ? monthFilterEl.value : 'all';
    const yearFilterEl = document.getElementById('yearFilter');
    const yearFilter = yearFilterEl ? yearFilterEl.value : 'all';

    const filtered = transactions.filter(t => {
        const d = new Date(t.date);
        const monthMatch = (monthFilter === 'all') || (d.getMonth() === parseInt(monthFilter, 10));
        const yearMatch = (yearFilter === 'all') || (d.getFullYear() === parseInt(yearFilter, 10));
        return monthMatch && yearMatch;
    });

    const totalIncome = filtered
        .filter(t => t.type === 'gelir')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpense = filtered
        .filter(t => t.type === 'gider')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = totalIncome - totalExpense;
    
    document.getElementById('totalIncome').textContent = totalIncome.toFixed(2) + ' ₺';
    document.getElementById('totalExpense').textContent = totalExpense.toFixed(2) + ' ₺';
    document.getElementById('balance').textContent = balance.toFixed(2) + ' ₺';
    
    // Bakiye negatifse kırmızı, pozitifse yeşil göster
    const balanceElement = document.getElementById('balance');
    if (balance < 0) {
        balanceElement.style.color = '#dc3545';
    } else if (balance > 0) {
        balanceElement.style.color = '#28a745';
    } else {
        balanceElement.style.color = 'white';
    }
}

// PDF'e dışa aktarma
function exportToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Başlık
    doc.setFontSize(18);
    doc.text('Kişisel Muhasebe Özeti', 105, 20, { align: 'center' });
    
    // Tarih
    doc.setFontSize(12);
    doc.text(`Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')}`, 105, 30, { align: 'center' });
    
    let y = 45;
    
    // Özet bilgileri
    const totalIncome = transactions
        .filter(t => t.type === 'gelir')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpense = transactions
        .filter(t => t.type === 'gider')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = totalIncome - totalExpense;
    
    doc.setFontSize(14);
    doc.text('Özet', 14, y);
    y += 10;
    
    doc.setFontSize(11);
    doc.text(`Toplam Gelir: ${totalIncome.toFixed(2)} ₺`, 14, y);
    y += 7;
    doc.text(`Toplam Gider: ${totalExpense.toFixed(2)} ₺`, 14, y);
    y += 7;
    doc.text(`Bakiye: ${balance.toFixed(2)} ₺`, 14, y);
    y += 15;
    
    // İşlemler listesi
    if (transactions.length > 0) {
        doc.setFontSize(14);
        doc.text('İşlemler', 14, y);
        y += 10;
        
        doc.setFontSize(10);
        const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
        
        sortedTransactions.forEach((transaction, index) => {
            if (y > 270) {
                doc.addPage();
                y = 20;
            }
            
            const date = new Date(transaction.date).toLocaleDateString('tr-TR');
            const typeLabel = transaction.type === 'gelir' ? 'Gelir' : 'Gider';
            const amount = transaction.amount.toFixed(2);
            
            doc.text(`${index + 1}. ${typeLabel} - ${transaction.description}`, 14, y);
            y += 6;
            doc.text(`   Tarih: ${date} | Tutar: ${amount} ₺`, 14, y);
            y += 8;
        });
    }
    
    // PDF'i indir
    doc.save(`muhasebe-raporu-${new Date().toISOString().split('T')[0]}.pdf`);
}

// Excel'e dışa aktarma
function exportToExcel() {
    // Özet verileri
    const totalIncome = transactions
        .filter(t => t.type === 'gelir')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpense = transactions
        .filter(t => t.type === 'gider')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const balance = totalIncome - totalExpense;
    
    // Özet sayfası
    const summaryData = [
        ['Kişisel Muhasebe Özeti'],
        ['Rapor Tarihi', new Date().toLocaleDateString('tr-TR')],
        [],
        ['Özet'],
        ['Toplam Gelir', totalIncome.toFixed(2) + ' ₺'],
        ['Toplam Gider', totalExpense.toFixed(2) + ' ₺'],
        ['Bakiye', balance.toFixed(2) + ' ₺'],
        [],
        ['İşlemler'],
        ['Sıra', 'Tip', 'Açıklama', 'Tutar (₺)', 'Tarih']
    ];
    
    // İşlemleri ekle
    const sortedTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    sortedTransactions.forEach((transaction, index) => {
        const date = new Date(transaction.date).toLocaleDateString('tr-TR');
        const typeLabel = transaction.type === 'gelir' ? 'Gelir' : 'Gider';
        summaryData.push([
            index + 1,
            typeLabel,
            transaction.description,
            transaction.amount.toFixed(2),
            date
        ]);
    });
    
    // Excel çalışma kitabı oluştur
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(summaryData);
    
    // Sütun genişliklerini ayarla
    ws['!cols'] = [
        { wch: 8 },  // Sıra
        { wch: 12 }, // Tip
        { wch: 30 }, // Açıklama
        { wch: 15 }, // Tutar
        { wch: 12 }  // Tarih
    ];
    
    XLSX.utils.book_append_sheet(wb, ws, 'Muhasebe Raporu');
    
    // Excel dosyasını indir
    XLSX.writeFile(wb, `muhasebe-raporu-${new Date().toISOString().split('T')[0]}.xlsx`);
}