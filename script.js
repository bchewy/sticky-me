class StickyNotesApp {
    constructor() {
        this.notes = [];
        this.selectedColor = 'yellow';
        this.selectedNote = null;
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        this.noteCounter = 0;
        
        this.canvas = document.getElementById('canvas');
        this.addNoteBtn = document.getElementById('add-note-btn');
        this.clearAllBtn = document.getElementById('clear-all-btn');
        this.colorOptions = document.querySelectorAll('.color-option');
        
        this.init();
    }
    
    init() {
        this.loadNotesFromStorage();
        this.setupEventListeners();
        this.renderNotes();
    }
    
    setupEventListeners() {
        this.addNoteBtn.addEventListener('click', () => this.createNote());
        this.clearAllBtn.addEventListener('click', () => this.clearAllNotes());
        
        this.colorOptions.forEach(option => {
            option.addEventListener('click', (e) => this.selectColor(e));
        });
        
        document.addEventListener('keydown', (e) => this.handleKeydown(e));
        
        this.canvas.addEventListener('click', (e) => {
            if (e.target === this.canvas || e.target.classList.contains('canvas-grid')) {
                this.deselectAllNotes();
            }
        });
        
        this.canvas.addEventListener('dblclick', (e) => {
            if (e.target === this.canvas || e.target.classList.contains('canvas-grid')) {
                const rect = this.canvas.getBoundingClientRect();
                const x = e.clientX - rect.left + this.canvas.scrollLeft;
                const y = e.clientY - rect.top + this.canvas.scrollTop;
                this.createNote(x, y);
            }
        });
    }
    
    selectColor(e) {
        this.colorOptions.forEach(option => option.classList.remove('active'));
        e.target.classList.add('active');
        this.selectedColor = e.target.dataset.color;
    }
    
    createNote(x = null, y = null) {
        const note = {
            id: ++this.noteCounter,
            text: 'Double-click to edit',
            color: this.selectedColor,
            x: x !== null ? x : Math.random() * 400 + 50,
            y: y !== null ? y : Math.random() * 300 + 50
        };
        
        this.notes.push(note);
        this.renderNote(note);
        this.saveNotesToStorage();
    }
    
    renderNotes() {
        const existingNotes = document.querySelectorAll('.sticky-note');
        existingNotes.forEach(note => note.remove());
        
        this.notes.forEach(note => this.renderNote(note));
    }
    
    renderNote(note) {
        const noteElement = document.createElement('div');
        noteElement.className = `sticky-note note-${note.color}`;
        noteElement.dataset.noteId = note.id;
        noteElement.style.left = `${note.x}px`;
        noteElement.style.top = `${note.y}px`;
        
        noteElement.innerHTML = `
            <button class="delete-btn" onclick="app.deleteNote(${note.id})">&times;</button>
            <textarea class="note-content" readonly>${note.text}</textarea>
        `;
        
        const textarea = noteElement.querySelector('.note-content');
        
        noteElement.addEventListener('mousedown', (e) => this.startDrag(e, note));
        noteElement.addEventListener('click', (e) => this.selectNote(e, note));
        
        textarea.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            this.editNote(textarea, note);
        });
        
        textarea.addEventListener('blur', () => {
            textarea.readOnly = true;
            note.text = textarea.value;
            this.saveNotesToStorage();
        });
        
        textarea.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.ctrlKey) {
                textarea.blur();
            }
            e.stopPropagation();
        });
        
        document.querySelector('.canvas-grid').appendChild(noteElement);
    }
    
    editNote(textarea, note) {
        textarea.readOnly = false;
        textarea.focus();
        textarea.select();
    }
    
    selectNote(e, note) {
        e.stopPropagation();
        this.deselectAllNotes();
        this.selectedNote = note;
        const noteElement = document.querySelector(`[data-note-id="${note.id}"]`);
        noteElement.classList.add('selected');
    }
    
    deselectAllNotes() {
        this.selectedNote = null;
        document.querySelectorAll('.sticky-note').forEach(note => {
            note.classList.remove('selected');
        });
    }
    
    startDrag(e, note) {
        if (e.target.classList.contains('note-content') && !e.target.readOnly) {
            return;
        }
        
        e.preventDefault();
        this.isDragging = true;
        this.selectNote(e, note);
        
        const noteElement = document.querySelector(`[data-note-id="${note.id}"]`);
        const rect = noteElement.getBoundingClientRect();
        const canvasRect = this.canvas.getBoundingClientRect();
        
        this.dragOffset.x = e.clientX - rect.left;
        this.dragOffset.y = e.clientY - rect.top;
        
        noteElement.classList.add('dragging');
        
        const handleMouseMove = (e) => {
            if (!this.isDragging) return;
            
            const x = e.clientX - canvasRect.left - this.dragOffset.x + this.canvas.scrollLeft;
            const y = e.clientY - canvasRect.top - this.dragOffset.y + this.canvas.scrollTop;
            
            noteElement.style.left = `${Math.max(0, x)}px`;
            noteElement.style.top = `${Math.max(0, y)}px`;
            
            note.x = Math.max(0, x);
            note.y = Math.max(0, y);
        };
        
        const handleMouseUp = () => {
            this.isDragging = false;
            noteElement.classList.remove('dragging');
            this.saveNotesToStorage();
            
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
        
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }
    
    deleteNote(noteId) {
        this.notes = this.notes.filter(note => note.id !== noteId);
        const noteElement = document.querySelector(`[data-note-id="${noteId}"]`);
        if (noteElement) {
            noteElement.remove();
        }
        this.saveNotesToStorage();
        
        if (this.selectedNote && this.selectedNote.id === noteId) {
            this.selectedNote = null;
        }
    }
    
    clearAllNotes() {
        if (this.notes.length === 0) return;
        
        if (confirm('Are you sure you want to delete all notes? This action cannot be undone.')) {
            this.notes = [];
            this.selectedNote = null;
            this.renderNotes();
            this.saveNotesToStorage();
        }
    }
    
    handleKeydown(e) {
        if (e.target.tagName === 'TEXTAREA') return;
        
        switch(e.key.toLowerCase()) {
            case 'n':
                if (!e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    this.createNote();
                }
                break;
            case 'delete':
            case 'backspace':
                if (this.selectedNote) {
                    e.preventDefault();
                    this.deleteNote(this.selectedNote.id);
                }
                break;
            case 'escape':
                this.deselectAllNotes();
                break;
        }
    }
    
    saveNotesToStorage() {
        try {
            localStorage.setItem('stickyNotes', JSON.stringify({
                notes: this.notes,
                noteCounter: this.noteCounter
            }));
        } catch (error) {
            console.warn('Could not save notes to localStorage:', error);
        }
    }
    
    loadNotesFromStorage() {
        try {
            const data = localStorage.getItem('stickyNotes');
            if (data) {
                const parsed = JSON.parse(data);
                this.notes = parsed.notes || [];
                this.noteCounter = parsed.noteCounter || 0;
            }
        } catch (error) {
            console.warn('Could not load notes from localStorage:', error);
            this.notes = [];
            this.noteCounter = 0;
        }
    }
}

const app = new StickyNotesApp();