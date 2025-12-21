import localforage from 'localforage';

// Initialize localforage
localforage.config({
    name: 'pixel-twin-studio',
    storeName: 'projects'
});

export const saveProject = async (project: any) => {
    try {
        await localforage.setItem('currentProject', project);
    } catch (error) {
        console.error('Failed to save project:', error);
        throw error;
    }
};

export const loadProject = async (): Promise<any> => {
    try {
        const project = await localforage.getItem('currentProject');
        return project;
    } catch (error) {
        console.error('Failed to load project:', error);
        return null;
    }
};
