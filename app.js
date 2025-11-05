// ====================================================================
// CONFIGURATION : REMPLACER PAR VOTRE VÉRITABLE URL DE WEBHOOK N8N
// ====================================================================
const WEBHOOK_URL = 'https://nutripulsehub.app.n8n.cloud/webhook/02d83603-232c-4916-b451-d14fb2fe2adf';
// Exemple : 'https://votre.n8n.cloud/webhook/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx';

// ====================================================================
// SCRIPT DE GESTION DU FORMULAIRE
// ====================================================================

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formulaire');
    const stepsContent = document.querySelector('.steps-content');
    
    // Ajout d'un conteneur pour les messages de résultat (succès/erreur)
    // Nous allons l'injecter après le formulaire
    const messageContainer = document.createElement('div');
    messageContainer.id = 'form-message';
    messageContainer.style.textAlign = 'center';
    messageContainer.style.marginTop = '20px';
    messageContainer.style.fontWeight = 'bold';
    form.parentNode.insertBefore(messageContainer, form.nextSibling);

    if (!form) {
        console.error("Erreur: Le formulaire avec l'ID 'formulaire' n'a pas été trouvé.");
        return;
    }

    form.addEventListener('submit', async (event) => {
        // Empêche la soumission classique du formulaire qui provoquerait un rechargement de page
        event.preventDefault(); 
        
        messageContainer.textContent = 'Envoi en cours... ⏳';
        messageContainer.style.color = '#333';
        form.classList.add('is-sending'); // Optionnel: pour désactiver visuellement le formulaire pendant l'envoi

        // 1. Récupération des données du formulaire
        const formData = new FormData(form);
        const data = {};

        // Parcours de toutes les paires clé/valeur pour construire l'objet JSON
        for (const [key, value] of formData.entries()) {
            // FormData renvoie toutes les valeurs pour les cases cochées/radios non sélectionnés.
            // Nous devons gérer uniquement les inputs sélectionnés (radios/checkboxes)
            // Pour les radios/checkboxes non cochées, la clé n'est pas ajoutée à l'objet.
            
            // NOTE : Le `name` du bouton `submit` (s'il en a un) peut être filtré si besoin, 
            // mais FormData est généralement intelligent.
            
            // Gestion des champs numériques (pour n8n, il est préférable d'envoyer des nombres réels)
            if (['age', 'poids_kg', 'taille_m', 'tour_taille_cm', 
                 'jours_cereales_tubercules', 'jours_legumineuses_noix', 
                 'jours_legumes', 'jours_fruits', 'jours_viandes_poissons_oeufs',
                 'jours_laitiers', 'jours_sucre_graisses', 'jours_fritures', 'jours_tres_sales'].includes(key)) {
                // Tentative de conversion en nombre (peut être null ou 0 si vide)
                data[key] = value ? parseFloat(value) : null;
            } else if (key === 'consentement') {
                // Gestion spécifique du consentement (checkbox)
                data[key] = value === 'on' ? true : false;
            } else {
                // Tous les autres champs (texte, tel, radio, etc.)
                data[key] = value.trim();
            }
        }
        
        // Finalisation du JSON à envoyer
        const payload = JSON.stringify(data);

        console.log("JSON prêt à envoyer :", data);
        console.log("URL Webhook :", WEBHOOK_URL);

        // 2. Envoi de la requête POST vers le Webhook n8n
        try {
            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    // Important : indiquer que le corps est au format JSON
                    'Content-Type': 'application/json' 
                },
                body: payload
            });

            // 3. Gérer la réponse de n8n
            if (response.ok) {
                // n8n renvoie généralement un statut 200/202 en cas de succès
                messageContainer.textContent = '✅ Succès ! Votre évaluation a été envoyée. Vous allez recevoir votre bilan personnalisé bientôt.';
                messageContainer.style.color = 'var(--ok, #166534)';
                form.reset(); // Réinitialiser le formulaire après l'envoi réussi
                // Masquer le formulaire après un succès
                form.style.display = 'none'; 

            } else {
                // Si le statut n'est pas OK (ex: 400, 500)
                const errorText = await response.text();
                messageContainer.textContent = `❌ Erreur (${response.status}) lors de l'envoi. Veuillez réessayer plus tard. Détail: ${errorText.substring(0, 50)}...`;
                messageContainer.style.color = 'var(--danger, #b91c1c)';
            }

        } catch (error) {
            // Gérer les erreurs de réseau (pas de connexion, erreur CORS, etc.)
            console.error('Erreur réseau ou Fetch :', error);
            messageContainer.textContent = `❌ Erreur de connexion : Impossible de joindre le serveur. Vérifiez l'URL du Webhook.`;
            messageContainer.style.color = 'var(--danger, #b91c1c)';
        } finally {
            form.classList.remove('is-sending');
        }
    });
});