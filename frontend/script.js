async function generateCard() {
    const usernameInput = document.getElementById('username');
    const generateBtn = document.querySelector('button');
    const statusMessage = document.getElementById('status-message');
    const loadingSpinner = document.getElementById('loading-spinner');
    const cardContent = document.getElementById('card-content');
    const cardUsername = document.getElementById('card-username');
    const cardBio = document.getElementById('card-bio');
    const cardSkills = document.getElementById('card-skills');
    
    const username = usernameInput.value.trim();

    if (!username) {
        alert("Please enter a GitHub username.");
        return;
    }

    // Prepare UI for loading
    generateBtn.disabled = true;
    statusMessage.style.display = 'none';
    loadingSpinner.style.display = 'flex';
    cardContent.style.display = 'none';

    try {
        // Determine the API URL: Use localhost for local development, relative path for production
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || !window.location.hostname;
        const apiUrl = isLocal ? 'http://localhost:8000/generate' : '/generate';

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username: username }),
        });

        const data = await response.json();

        if (response.ok) {
            // Hide loading and show card content
            loadingSpinner.style.display = 'none';
            cardContent.style.display = 'block';

            // Fill in the data
            const cardAvatar = document.getElementById('card-avatar');
            const cardName = document.getElementById('card-name');
            const cardFollowers = document.getElementById('card-followers');
            const cardRepos = document.getElementById('card-repos');

            cardAvatar.src = data.avatar_url;
            cardName.textContent = data.name || data.username;
            cardUsername.textContent = `@${data.username}`;
            cardBio.textContent = data.bio;
            cardFollowers.textContent = `👥 ${data.followers} followers`;
            cardRepos.textContent = `📦 ${data.public_repos} repos`;

            // Clear previous skills and add new ones
            cardSkills.innerHTML = '';
            data.skills.forEach(skill => {
                const span = document.createElement('span');
                span.className = 'skill-tag';
                span.textContent = skill;
                cardSkills.appendChild(span);
            });
        } else {
            loadingSpinner.style.display = 'none';
            statusMessage.style.display = 'block';
            statusMessage.textContent = `Error: ${data.detail || 'Something went wrong'}`;
        }
    } catch (error) {
        console.error("Fetch error:", error);
        loadingSpinner.style.display = 'none';
        statusMessage.style.display = 'block';
        statusMessage.textContent = "Could not connect to the backend server. Make sure it's running!";
    } finally {
        generateBtn.disabled = false;
    }
}

function copyCardLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        const copyBtn = document.getElementById('copy-btn');
        const originalText = copyBtn.textContent;
        copyBtn.textContent = '✅ Copied!';
        setTimeout(() => {
            copyBtn.textContent = originalText;
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
}

function shareOnLinkedIn() {
    const url = window.location.href;
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    window.open(linkedinUrl, '_blank');
}

function shareOnWhatsApp() {
    const username = document.getElementById('card-username').textContent.replace('@', '');
    const text = `Check out my GitHub Dev Card for ${username}!`;
    const url = window.location.href;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text + " " + url)}`;
    window.open(whatsappUrl, '_blank');
}

async function downloadCard() {
    const card = document.getElementById('card-display');
    const username = document.getElementById('card-username').textContent.replace('@', '');
    const downloadBtn = document.getElementById('download-btn');
    
    // Temporarily hide buttons for a clean capture
    const socialActions = document.querySelector('.social-actions');
    socialActions.style.display = 'none';
    
    downloadBtn.disabled = true;
    downloadBtn.textContent = '⌛ Capturing...';

    try {
        const canvas = await html2canvas(card, {
            backgroundColor: null,
            scale: 3, // High resolution
            useCORS: true, // For GitHub avatar
            logging: false,
            borderRadius: 24
        });

        const image = canvas.toDataURL("image/png");
        const link = document.createElement('a');
        link.download = `github-card-${username}.png`;
        link.href = image;
        link.click();
    } catch (err) {
        console.error('Download failed:', err);
        alert('Failed to generate image. Please try again.');
    } finally {
        socialActions.style.display = 'grid';
        downloadBtn.disabled = false;
        downloadBtn.textContent = '💾 Download PNG';
    }
}

function visitGitHubProfile() {
    const username = document.getElementById('card-username').textContent.replace('@', '');
    window.open(`https://github.com/${username}`, '_blank');
}
