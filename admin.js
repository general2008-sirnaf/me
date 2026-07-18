    // Check if already logged in
    const adminUser = localStorage.getItem('adminUser');
    if (adminUser) {
      window.location.href = 'dashboard.html';
    }