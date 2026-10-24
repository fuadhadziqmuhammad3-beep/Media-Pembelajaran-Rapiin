interface UserProgress {
  name: string;
  completedSteps: number;
  totalSteps: number;
}

class Dashboard {
  private userData: UserProgress;

  constructor(data: UserProgress) {
    this.userData = data;
    this.init();
  }

  private init(): void {
    this.renderUser();
    this.renderProgress();
  }

  private renderUser(): void {
    const userNameEl = document.getElementById('userName');
    const welcomeHeadingEl = document.getElementById('welcomeHeading');

    if (userNameEl) userNameEl.textContent = this.userData.name;
    if (welcomeHeadingEl) welcomeHeadingEl.textContent = `Selamat datang, ${this.userData.name}`;
  }

  private renderProgress(): void {
    const completedEl = document.getElementById('completedSteps');
    const progressBarEl = document.getElementById('progressBar');

    if (completedEl) {
      completedEl.textContent = this.userData.completedSteps.toString();
    }

    if (progressBarEl) {
      const percentage = (this.userData.completedSteps / this.userData.totalSteps) * 100;
      progressBarEl.style.width = `${percentage}%`;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const currentUser: UserProgress = {
    name: 'Siswa',
    completedSteps: 16,
    totalSteps: 16
  };

  new Dashboard(currentUser);
});