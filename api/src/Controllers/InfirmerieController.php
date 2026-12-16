<?php

namespace App\Controllers;

use App\Helpers\Auth;
use App\Helpers\Database;
use App\Helpers\Request;
use App\Helpers\Response;
use PDO;

class InfirmerieController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::connection();
    }

    public function login(): void
    {
        $body = Request::json();
        $email = trim(strtolower($body['email'] ?? ''));
        $password = $body['password'] ?? '';
        if ($email === '' || $password === '') {
            Response::error('Email et mot de passe requis', 422);
        }
        $user = Auth::attempt($email, $password);
        if (!$user) {
            Response::error('Identifiants incorrects', 401);
        }
        if (strtolower((string) $user['status']) === 'inactif') {
            Response::error('Compte inactif', 403);
        }
        Response::success([
            'token' => Auth::issueToken($user),
            'user' => Auth::mapUser($user),
        ], 'Connexion réussie');
    }

    public function me(): void
    {
        Response::success(Auth::mapUser(Auth::requireAuth()));
    }

    public function register(): void
    {
        $body = Request::json();
        $email = trim(strtolower($body['email'] ?? ''));
        $password = $body['password'] ?? '';
        if ($email === '' || $password === '') {
            Response::error('Email et mot de passe requis', 422);
        }
        $exists = $this->db->prepare('SELECT id FROM users WHERE email = ?');
        $exists->execute([$email]);
        if ($exists->fetch()) {
            Response::error('Cet e-mail est déjà utilisé.', 409);
        }
        $id = $this->newId();
        $this->db->prepare(
            'INSERT INTO users (id, email, password_hash, nom, prenom, contact, genre, matricule, type_compte, status, date_inscription)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())'
        )->execute([
            $id,
            $email,
            password_hash($password, PASSWORD_DEFAULT),
            $body['nom'] ?? '',
            $body['prenom'] ?? '',
            $body['contact'] ?? '',
            $body['genre'] ?? '',
            $body['matricule'] ?? '',
            $body['typeCompte'] ?? 'Medecin',
            $body['status'] ?? 'Actif',
        ]);
        Response::success(['id' => $id], 'Compte créé', 201);
    }

    public function changePassword(): void
    {
        $auth = Auth::requireAuth();
        $body = Request::json();
        $current = $body['currentPassword'] ?? '';
        $next = $body['newPassword'] ?? '';
        $stmt = $this->db->prepare('SELECT password_hash FROM users WHERE id = ?');
        $stmt->execute([$auth['id']]);
        $hash = $stmt->fetchColumn();
        if (!$hash || !password_verify($current, $hash)) {
            Response::error('Mot de passe actuel incorrect', 422);
        }
        if (strlen($next) < 6) {
            Response::error('Le nouveau mot de passe doit contenir au moins 6 caractères', 422);
        }
        $this->db->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($next, PASSWORD_DEFAULT), $auth['id']]);
        Response::success(null, 'Mot de passe modifié');
    }

    public function users(): void
    {
        Auth::requireAuth();
        $rows = $this->db->query('SELECT * FROM users ORDER BY nom, prenom')->fetchAll();
        Response::success(array_map([Auth::class, 'mapUser'], $rows));
    }

    public function user(array $p): void
    {
        Auth::requireAuth();
        $stmt = $this->db->prepare('SELECT * FROM users WHERE id = ?');
        $stmt->execute([$p['id']]);
        $row = $stmt->fetch();
        Response::success($row ? Auth::mapUser($row) : null);
    }

    public function updateUser(array $p): void
    {
        Auth::requireAuth();
        $body = Request::json();
        $map = [
            'nom' => 'nom',
            'prenom' => 'prenom',
            'contact' => 'contact',
            'genre' => 'genre',
            'matricule' => 'matricule',
            'typeCompte' => 'type_compte',
            'status' => 'status',
            'email' => 'email',
        ];
        $sets = [];
        $values = [];
        foreach ($map as $from => $col) {
            if (array_key_exists($from, $body)) {
                $sets[] = "`{$col}` = ?";
                $values[] = $body[$from];
            }
        }
        if (!empty($body['password'])) {
            $sets[] = 'password_hash = ?';
            $values[] = password_hash($body['password'], PASSWORD_DEFAULT);
        }
        if (!$sets) {
            Response::error('Aucune donnée à mettre à jour', 422);
        }
        $values[] = $p['id'];
        $this->db->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($values);
        $this->user($p);
    }

    public function medicaments(): void
    {
        Auth::requireAuth();
        $rows = $this->db->query('SELECT * FROM medicaments ORDER BY nom_commercial')->fetchAll();
        Response::success(array_map([$this, 'mapMedicament'], $rows));
    }

    public function medicament(array $p): void
    {
        Auth::requireAuth();
        $stmt = $this->db->prepare('SELECT * FROM medicaments WHERE id = ?');
        $stmt->execute([$p['id']]);
        $row = $stmt->fetch();
        Response::success($row ? $this->mapMedicament($row) : null);
    }

    public function medicamentByName(array $p): void
    {
        Auth::requireAuth();
        $stmt = $this->db->prepare('SELECT * FROM medicaments WHERE nom_commercial = ?');
        $stmt->execute([urldecode($p['name'])]);
        Response::success(array_map([$this, 'mapMedicament'], $stmt->fetchAll()));
    }

    public function createMedicament(): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $id = $b['id'] ?? $this->newId();
        $this->db->prepare(
            'INSERT INTO medicaments (id, nom_commercial, nom_generique, categorie, forme, dosage, quantite_dispo, seuil_minimum, date_peremption, date_entree_stock, date_approvisionnement, nom_fournisseur, contact, adresse_email, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $id,
            $b['nom_commercial'] ?? '',
            $b['nom_generique'] ?? '',
            $b['categorie'] ?? '',
            $b['forme'] ?? '',
            $this->encodeDosage($b['dosage'] ?? null),
            (int) ($b['quantite_dispo'] ?? 0),
            (int) ($b['seuil_minimum'] ?? 0),
            $b['date_peremption'] ?? null,
            $b['date_entree_stock'] ?? date('c'),
            $b['date_approvisionnement'] ?? null,
            $b['nom_fournisseur'] ?? null,
            $b['contact'] ?? null,
            $b['adresse_email'] ?? null,
            array_key_exists('is_active', $b) && $b['is_active'] === false ? 0 : 1,
        ]);
        Response::success(['id' => $id], 'Médicament ajouté', 201);
    }

    public function updateMedicament(array $p): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $this->db->prepare(
            'UPDATE medicaments SET nom_commercial=?, nom_generique=?, categorie=?, forme=?, quantite_dispo=?, seuil_minimum=?, date_peremption=?, is_active=? WHERE id=?'
        )->execute([
            $b['nom_commercial'] ?? '',
            $b['nom_generique'] ?? '',
            $b['categorie'] ?? '',
            $b['forme'] ?? '',
            (int) ($b['quantite_dispo'] ?? 0),
            (int) ($b['seuil_minimum'] ?? 0),
            $b['date_peremption'] ?? null,
            array_key_exists('is_active', $b) && $b['is_active'] === false ? 0 : 1,
            $p['id'],
        ]);
        $this->medicament($p);
    }

    public function updateQuantity(array $p): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $this->db->prepare('UPDATE medicaments SET quantite_dispo = ? WHERE id = ?')
            ->execute([(int) ($b['quantite_dispo'] ?? 0), $p['id']]);
        Response::success(null, 'Quantité mise à jour');
    }

    public function setActive(array $p): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $this->db->prepare('UPDATE medicaments SET is_active = ? WHERE id = ?')
            ->execute([!empty($b['is_active']) ? 1 : 0, $p['id']]);
        Response::success(null, 'Statut mis à jour');
    }

    public function consultations(): void
    {
        Auth::requireAuth();
        $rows = $this->db->query('SELECT * FROM consultations')->fetchAll();
        Response::success(array_map([$this, 'mapConsultation'], $rows));
    }

    public function consultation(array $p): void
    {
        Auth::requireAuth();
        $stmt = $this->db->prepare('SELECT * FROM consultations WHERE id = ?');
        $stmt->execute([$p['id']]);
        $row = $stmt->fetch();
        Response::success($row ? $this->mapConsultation($row) : null);
    }

    public function createConsultation(): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $id = $this->newId();
        $this->saveConsultation($id, $b, true);
        Response::success(['id' => $id], 'Consultation ajoutée', 201);
    }

    public function updateConsultation(array $p): void
    {
        Auth::requireAuth();
        $this->saveConsultation($p['id'], Request::json(), false);
        $this->consultation($p);
    }

    public function deleteConsultation(array $p): void
    {
        Auth::requireAuth();
        $this->db->prepare('DELETE FROM consultations WHERE id = ?')->execute([$p['id']]);
        Response::success(null, 'Consultation supprimée');
    }

    public function historique(): void
    {
        Auth::requireAuth();
        $rows = $this->db->query('SELECT * FROM histo_approvisionnement ORDER BY date_action DESC')->fetchAll();
        Response::success(array_map([$this, 'mapHisto'], $rows));
    }

    public function createHistorique(): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $id = $this->newId();
        $this->db->prepare(
            'INSERT INTO histo_approvisionnement (id, nom_utilisateur, utilisateur_id, date_action, type_action, texte_sur_action, nom_medicament, medicament_id, quantite)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $id,
            $b['nom_utilisateur'] ?? '',
            $b['utilisateur_id'] ?? null,
            $b['date_action'] ?? date('c'),
            $b['type_action'] ?? '',
            $b['texte_sur_action'] ?? '',
            $b['nom_medicament'] ?? '',
            $b['medicament_id'] ?? null,
            (int) ($b['quantite'] ?? 0),
        ]);
        Response::success(['id' => $id], 'Mouvement enregistré', 201);
    }

    public function notifications(): void
    {
        Auth::requireAuth();
        $rows = $this->db->query('SELECT * FROM notifications ORDER BY date DESC')->fetchAll();
        Response::success(array_map([$this, 'mapNotification'], $rows));
    }

    public function createNotification(): void
    {
        Auth::requireAuth();
        $b = Request::json();
        $id = $b['id'] ?? $this->newId();
        $stmt = $this->db->prepare('SELECT id FROM notifications WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->fetch()) {
            Response::success(['id' => $id], 'Déjà existante');
        }
        $this->db->prepare(
            'INSERT INTO notifications (id, titre, message, type, date, lu, user_id, roles) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $id,
            $b['titre'] ?? '',
            $b['message'] ?? '',
            $b['type'] ?? 'consultation',
            $b['date'] ?? date('c'),
            !empty($b['lu']) ? 1 : 0,
            $b['user_id'] ?? null,
            isset($b['roles']) ? json_encode($b['roles']) : null,
        ]);
        Response::success(['id' => $id], 'Notification créée', 201);
    }

    public function markNotification(array $p): void
    {
        Auth::requireAuth();
        $this->db->prepare('UPDATE notifications SET lu = 1 WHERE id = ?')->execute([$p['id']]);
        Response::success(null);
    }

    public function markAllNotifications(): void
    {
        Auth::requireAuth();
        $this->db->exec('UPDATE notifications SET lu = 1 WHERE lu = 0');
        Response::success(null);
    }

    private function saveConsultation(string $id, array $b, bool $insert): void
    {
        $values = [
            $b['nom'] ?? '',
            $b['prenom'] ?? '',
            $b['matricule'] ?? '',
            isset($b['age']) ? (int) $b['age'] : null,
            $b['typePatient'] ?? '',
            $b['sexe'] ?? '',
            $b['telephone'] ?? '',
            $b['motif'] ?? '',
            $b['dateConsultation'] ?? '',
            $b['heureConsultation'] ?? '',
            $b['diagnostic'] ?? '',
            $b['traitement'] ?? '',
            $b['praticien'] ?? '',
            $b['quantite'] ?? '',
            $b['nom_medecin'] ?? '',
            $b['contact'] ?? '',
            $b['email'] ?? '',
        ];
        if ($insert) {
            $this->db->prepare(
                'INSERT INTO consultations (nom, prenom, matricule, age, type_patient, sexe, telephone, motif, date_consultation, heure_consultation, diagnostic, traitement, praticien, quantite, nom_medecin, contact, email, id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            )->execute([...$values, $id]);
            return;
        }
        $this->db->prepare(
            'UPDATE consultations SET nom=?, prenom=?, matricule=?, age=?, type_patient=?, sexe=?, telephone=?, motif=?, date_consultation=?, heure_consultation=?, diagnostic=?, traitement=?, praticien=?, quantite=?, nom_medecin=?, contact=?, email=? WHERE id=?'
        )->execute([...$values, $id]);
    }

    private function mapMedicament(array $row): array
    {
        $dosage = $row['dosage'] ?? null;
        $decoded = $dosage ? json_decode($dosage, true) : null;
        return [
            'id' => $row['id'],
            'nom_commercial' => $row['nom_commercial'],
            'nom_generique' => $row['nom_generique'],
            'categorie' => $row['categorie'],
            'forme' => $row['forme'],
            'dosage' => is_array($decoded) ? $decoded : ($dosage ? [$dosage] : []),
            'quantite_dispo' => (int) $row['quantite_dispo'],
            'seuil_minimum' => (int) $row['seuil_minimum'],
            'date_peremption' => $row['date_peremption'],
            'date_entree_stock' => $row['date_entree_stock'],
            'date_approvisionnement' => $row['date_approvisionnement'],
            'nom_fournisseur' => $row['nom_fournisseur'],
            'contact' => $row['contact'],
            'adresse_email' => $row['adresse_email'],
            'is_active' => (bool) $row['is_active'],
        ];
    }

    private function mapConsultation(array $row): array
    {
        return [
            'id' => $row['id'],
            'nom' => $row['nom'],
            'prenom' => $row['prenom'],
            'matricule' => $row['matricule'],
            'age' => $row['age'] !== null ? (int) $row['age'] : null,
            'typePatient' => $row['type_patient'],
            'sexe' => $row['sexe'],
            'telephone' => $row['telephone'],
            'motif' => $row['motif'],
            'dateConsultation' => $row['date_consultation'],
            'heureConsultation' => $row['heure_consultation'],
            'diagnostic' => $row['diagnostic'],
            'traitement' => $row['traitement'],
            'praticien' => $row['praticien'],
            'quantite' => $row['quantite'],
            'nom_medecin' => $row['nom_medecin'],
            'contact' => $row['contact'],
            'email' => $row['email'],
        ];
    }

    private function mapHisto(array $row): array
    {
        return [
            'id' => $row['id'],
            'nom_utilisateur' => $row['nom_utilisateur'],
            'utilisateur_id' => $row['utilisateur_id'],
            'date_action' => $row['date_action'],
            'type_action' => $row['type_action'],
            'texte_sur_action' => $row['texte_sur_action'],
            'nom_medicament' => $row['nom_medicament'],
            'medicament_id' => $row['medicament_id'],
            'quantite' => $row['quantite'] !== null ? (int) $row['quantite'] : null,
        ];
    }

    private function mapNotification(array $row): array
    {
        $roles = $row['roles'] ? json_decode($row['roles'], true) : null;
        return [
            'id' => $row['id'],
            'titre' => $row['titre'],
            'message' => $row['message'],
            'type' => $row['type'],
            'date' => $row['date'],
            'lu' => (bool) $row['lu'],
            'user_id' => $row['user_id'],
            'roles' => is_array($roles) ? $roles : [],
        ];
    }

    private function encodeDosage($dosage): ?string
    {
        if ($dosage === null || $dosage === '') {
            return null;
        }
        return json_encode(is_array($dosage) ? $dosage : [$dosage]);
    }

    private function newId(): string
    {
        return bin2hex(random_bytes(12));
    }
}
