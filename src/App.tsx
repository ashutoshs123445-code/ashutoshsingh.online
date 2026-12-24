import { useState } from 'react';
import { BackgroundJourney } from './components/BackgroundJourney';
import { ContactFooter } from './components/ContactFooter';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { JarvisWidget } from './components/JarvisWidget';
import { Navbar } from './components/Navbar';
import { NeuralCanvas } from './components/NeuralCanvas';
import { ProfileAndExperience } from './components/ProfileAndExperience';
import { ProjectModal } from './components/ProjectModal';
import { ProjectsShowcase } from './components/ProjectsShowcase';
import { ResponseMessenger } from './components/ResponseMessenger';
import type { ProjectItem } from './data/portfolioData';

export default function App() {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [jarvisOpen, setJarvisOpen] = useState(false);

  return (
    <>
      <NeuralCanvas />
      <Navbar />

      <main>
        <HeroSection onOpenJarvis={() => setJarvisOpen(true)} />
        <ProfileAndExperience />
        <ProjectsShowcase onSelectProject={setSelectedProject} />
        <BackgroundJourney />
        <ErrorBoundary>
          <ResponseMessenger />
        </ErrorBoundary>
        <ContactFooter />
      </main>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />

      <JarvisWidget
        isOpen={jarvisOpen}
        onToggle={() => setJarvisOpen((prev) => !prev)}
        onClose={() => setJarvisOpen(false)}
      />
    </>
  );
}
