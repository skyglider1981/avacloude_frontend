import { useState } from 'react';

interface DeleteButtonProps {
  entityType: 'avatars' | 'offers' | 'experiments' | 'profiles' | 'jtbd' | 'cjm' | 'swot' | 'interviews';
  entityId: string;
  entityName?: string;
  onDeleted?: () => void;
  size?: 'sm' | 'md';
  showText?: boolean;
}

export function DeleteButton({ 
  entityType, 
  entityId, 
  entityName,
  onDeleted,
  size = 'sm',
  showText = false 
}: DeleteButtonProps) {
  const [deleting, setDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`https://api.avacloude.com/api/delete/${entityType}/${entityId}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      
      if (data.success) {
        onDeleted?.();
      } else {
        alert('Ошибка удаления: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Ошибка удаления');
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  const sizeClasses = size === 'sm' 
    ? 'p-1 text-xs' 
    : 'px-3 py-1.5 text-sm';

  if (showConfirm) {
    return (
      <div className="flex items-center gap-1">
        <span className="text-xs text-red-600">Удалить?</span>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className={`${sizeClasses} bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50`}
        >
          {deleting ? '...' : 'Да'}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          className={`${sizeClasses} bg-slate-200 text-slate-600 rounded hover:bg-slate-300`}
        >
          Нет
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className={`${sizeClasses} text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors`}
      title={`Удалить ${entityName || ''}`}
    >
      🗑️{showText && ' Удалить'}
    </button>
  );
}


interface BulkDeleteButtonProps {
  entityType: 'avatars' | 'offers' | 'experiments' | 'jtbd' | 'cjm' | 'interviews';
  selectedIds: string[];
  onDeleted?: () => void;
  onClearSelection?: () => void;
}

export function BulkDeleteButton({ 
  entityType, 
  selectedIds, 
  onDeleted,
  onClearSelection 
}: BulkDeleteButtonProps) {
  const [deleting, setDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  if (selectedIds.length === 0) return null;

  const handleBulkDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`https://api.avacloude.com/api/delete/${entityType}/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      });
      const data = await response.json();
      
      if (data.success) {
        onDeleted?.();
        onClearSelection?.();
      } else {
        alert(`Удалено: ${data.deleted}. Ошибки: ${data.errors?.join(', ')}`);
      }
    } catch (error) {
      console.error('Bulk delete error:', error);
      alert('Ошибка удаления');
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
        <span className="text-sm text-red-700">
          Удалить {selectedIds.length} элементов?
        </span>
        <button
          onClick={handleBulkDelete}
          disabled={deleting}
          className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:opacity-50"
        >
          {deleting ? 'Удаляем...' : 'Да, удалить'}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          className="px-3 py-1 bg-slate-200 text-slate-600 text-sm rounded hover:bg-slate-300"
        >
          Отмена
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded border border-red-200 transition-colors"
    >
      🗑️ Удалить выбранные ({selectedIds.length})
    </button>
  );
}


interface ClearAllButtonProps {
  entityType: 'experiments' | 'interviews' | 'jtbd' | 'cjm' | 'swot';
  entityLabel: string;
  onCleared?: () => void;
}

export function ClearAllButton({ entityType, entityLabel, onCleared }: ClearAllButtonProps) {
  const [clearing, setClearing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleClear = async () => {
    setClearing(true);
    try {
      const response = await fetch(`https://api.avacloude.com/api/delete/clear/${entityType}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      
      if (data.success) {
        onCleared?.();
      } else {
        alert('Ошибка очистки: ' + (data.error || 'Неизвестная ошибка'));
      }
    } catch (error) {
      console.error('Clear error:', error);
      alert('Ошибка очистки');
    } finally {
      setClearing(false);
      setShowConfirm(false);
    }
  };

  if (showConfirm) {
    return (
      <div className="flex items-center gap-2 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
        <span className="text-sm text-red-700">
          ⚠️ Удалить ВСЕ {entityLabel}?
        </span>
        <button
          onClick={handleClear}
          disabled={clearing}
          className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:opacity-50"
        >
          {clearing ? 'Очищаем...' : 'Да, очистить'}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          className="px-3 py-1 bg-slate-200 text-slate-600 text-sm rounded hover:bg-slate-300"
        >
          Отмена
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className="px-3 py-1.5 text-xs text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
    >
      🗑️ Очистить всё
    </button>
  );
}
