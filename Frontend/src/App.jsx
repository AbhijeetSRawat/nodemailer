import { useState, useRef } from 'react';
import Papa from 'papaparse';
import axios from 'axios';
import './App.css';

function App() {
  const [csvData, setCsvData] = useState([]);
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Generate and download dummy CSV template
  const downloadTemplate = () => {
    const csvContent = 'sr no.,email\n1,dummy@gmail.com';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'email_template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    setStatus({ type: 'success', message: '✓ Template downloaded successfully!' });
    setTimeout(() => setStatus({ type: '', message: '' }), 3000);
  };

  // Handle file selection
  const handleFileSelect = (file) => {
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      setStatus({ type: 'error', message: '✗ Please upload a CSV file' });
      return;
    }

    setFileName(file.name);
    setStatus({ type: 'info', message: '⏳ Parsing CSV file...' });

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        // Validate headers
        const headers = results.meta.fields;
        if (!headers.includes('sr no.') || !headers.includes('email')) {
          setStatus({
            type: 'error',
            message: '✗ Invalid CSV format. Required columns: "sr no." and "email"'
          });
          setCsvData([]);
          setFileName('');
          return;
        }

        // Validate data
        const validEmails = results.data.filter(row => {
          const email = row.email?.trim();
          return email && email.includes('@');
        });

        if (validEmails.length === 0) {
          setStatus({ type: 'error', message: '✗ No valid emails found in CSV' });
          setCsvData([]);
          setFileName('');
          return;
        }

        setCsvData(validEmails);
        setStatus({
          type: 'success',
          message: `✓ Successfully parsed ${validEmails.length} email(s)`
        });
      },
      error: (error) => {
        setStatus({ type: 'error', message: `✗ Error parsing CSV: ${error.message}` });
        setCsvData([]);
        setFileName('');
      }
    });
  };

  // Handle drag and drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  };

  // Handle click to upload
  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    handleFileSelect(file);
  };

  // Send emails to backend
  const sendEmails = async () => {
    if (csvData.length === 0) {
      setStatus({ type: 'error', message: '✗ Please upload a CSV file first' });
      return;
    }

    setIsLoading(true);
    setStatus({ type: 'info', message: '⏳ Sending emails...' });

    try {
      const emails = csvData.map(row => row.email.trim());

      const response = await axios.post('http://localhost:5000/api/mail/send-bulk-mails', {
        emails: emails
      });

      if (response.data.success) {
        setStatus({
          type: 'success',
          message: `✓ ${response.data.message}`
        });
        // Clear data after successful send
        setTimeout(() => {
          setCsvData([]);
          setFileName('');
        }, 2000);
      }
    } catch (error) {
      console.error('Error sending emails:', error);
      setStatus({
        type: 'error',
        message: `✗ Failed to send emails: ${error.response?.data?.message || error.message}`
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Clear uploaded data
  const clearData = () => {
    setCsvData([]);
    setFileName('');
    setStatus({ type: '', message: '' });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="app">
      <div className="container">
        {/* Header */}
        <header className="header">
          <h1 className="gradient-text">📧 Mail Service</h1>
          <p>Upload your CSV file and send bulk emails effortlessly</p>
        </header>

        {/* Main Content */}
        <main className="main-content">
          {/* Template Download Section */}
          <section className="template-section glass-card">
            <p>Don't have a CSV file? Download our template to get started</p>
            <button className="btn btn-secondary" onClick={downloadTemplate}>
              📥 Download CSV Template
            </button>
          </section>

          {/* Upload Section */}
          <section className="upload-section glass-card">
            <div
              className={`upload-area ${isDragging ? 'drag-over' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleClick}
            >
              <div className="upload-icon">📁</div>
              <h3>Upload CSV File</h3>
              <p>Drag and drop your CSV file here, or click to browse</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Required columns: <strong>sr no.</strong> and <strong>email</strong>
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileInputChange}
              />
            </div>

            {fileName && (
              <div className="file-info">
                <p>📄 Selected file: <strong>{fileName}</strong></p>
              </div>
            )}
          </section>

          {/* Preview Section */}
          {csvData.length > 0 && (
            <section className="preview-section glass-card fade-in">
              <h3>📊 Preview ({csvData.length} emails)</h3>
              <div className="preview-table-container">
                <table className="preview-table">
                  <thead>
                    <tr>
                      <th>Sr No.</th>
                      <th>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {csvData.map((row, index) => (
                      <tr key={index}>
                        <td>{row['sr no.'] || index + 1}</td>
                        <td>{row.email}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Action Buttons */}
          {csvData.length > 0 && (
            <div className="action-buttons fade-in">
              <button
                className="btn btn-primary"
                onClick={sendEmails}
                disabled={isLoading}
              >
                {isLoading && <span className="loading-spinner"></span>}
                {isLoading ? 'Sending...' : '📨 Send Emails'}
              </button>
              <button
                className="btn btn-secondary"
                onClick={clearData}
                disabled={isLoading}
              >
                🗑️ Clear
              </button>
            </div>
          )}

          {/* Status Messages */}
          {status.message && (
            <div className={`status-message ${status.type}`}>
              {status.message}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
