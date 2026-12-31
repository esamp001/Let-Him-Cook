import { useState, type CSSProperties } from 'react';
import { Button, Checkbox, Modal, Input, Empty } from 'antd';
import { PlusOutlined, DeleteOutlined, BulbOutlined, ClearOutlined } from '@ant-design/icons';
import { SignInPrompt } from '../components/SignInPrompt';
import { toast } from '../components/Toast';
import { useCurrentUser } from '../hooks/useCurrentUser';
import type { ShoppingListPageProps } from '../types/interfaces/ShoppingListPageProps';
import { culinaryPalette } from '../theme/themeConfig';

const styles: Record<string, CSSProperties> = {
  wrapper: {
    padding: '32px 0 64px'
  },
  container: {
    maxWidth: 920,
    margin: '0 auto',
    padding: '0 24px'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    // On a phone, the buttons move below the title.
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24
  },
  title: {
    fontSize: 26,
    fontWeight: 800,
    color: culinaryPalette.text,
    margin: 0
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: 12
  },
  addItemButton: {
    height: 42,
    fontWeight: 600
  },
  waitingNote: {
    margin: '-12px 0 16px',
    fontSize: 14,
    color: culinaryPalette.textMuted
  },
  itemsCard: {
    backgroundColor: culinaryPalette.surface,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`,
    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.03)',
    overflow: 'hidden',
    marginBottom: 24
  },
  itemRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    padding: '16px 20px',
    borderBottom: `1px solid ${culinaryPalette.borderSubtle}`
  },
  itemLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    flex: 1,
    minWidth: 0,
    minHeight: 40,
    cursor: 'pointer'
  },
  itemName: {
    fontSize: 15,
    fontWeight: 600,
    color: culinaryPalette.textSecondary,
    minWidth: 0,
    overflowWrap: 'break-word'
  },
  checkedItemName: {
    textDecoration: 'line-through',
    color: culinaryPalette.textSubtle
  },
  itemRight: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 16,
    maxWidth: '45%',
    textAlign: 'right'
  },
  itemQuantity: {
    fontSize: 14,
    color: culinaryPalette.textMuted,
    fontWeight: 500
  },
  checkedItemQuantity: {
    color: culinaryPalette.textSubtle
  },
  deleteButton: {
    background: 'none',
    border: 'none',
    color: culinaryPalette.textSubtle,
    cursor: 'pointer',
    width: 40,
    height: 40,
    marginRight: -12,
    padding: 0,
    flexShrink: 0,
    fontSize: 15
  },
  emptyCard: {
    backgroundColor: culinaryPalette.surface,
    borderRadius: 16,
    border: `1px solid ${culinaryPalette.border}`,
    padding: '48px 24px',
    textAlign: 'center',
    marginBottom: 24
  },
  tipBanner: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: culinaryPalette.warmSurface,
    border: `1px solid ${culinaryPalette.warmBorder}`,
    borderRadius: 12,
    padding: '14px 18px'
  },
  tipIcon: {
    fontSize: 18,
    color: culinaryPalette.primary,
    marginTop: 2
  },
  tipContent: {
    fontSize: 13,
    color: culinaryPalette.textSecondary,
    lineHeight: 1.5
  },
  tipTitle: {
    fontWeight: 700,
    color: culinaryPalette.primary
  },
  modalFields: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    marginTop: 16
  },
  modalLabel: {
    display: 'block',
    marginBottom: 6,
    fontWeight: 500
  }
};

const ShoppingListPage = ({
  items,
  waitingChangeCount,
  isListUnavailable,
  onToggleItem,
  onDeleteItem,
  onClearAll,
  onAddItem,
  onExploreRecipes,
}: ShoppingListPageProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('');
  const { currentUser, isLoadingUser } = useCurrentUser();

  const handleCreateItem = () => {
    if (!newItemName.trim()) {
      toast.warning('Please enter an item name');
      return;
    }
    // The shopping list hook shows the result once the item is saved.
    onAddItem(newItemName.trim(), newItemQty.trim() || '1');
    setNewItemName('');
    setNewItemQty('');
    setIsModalOpen(false);
  };

  const handleClearWithConfirm = () => {
    if (items.length === 0) return;
    Modal.confirm({
      title: 'Clear Shopping List?',
      content: 'Are you sure you want to remove all items from your shopping list?',
      okText: 'Clear All',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk() {
        onClearAll();
        toast.info('Shopping list cleared');
      },
    });
  };

  if (!isLoadingUser && !currentUser) {
    return (
      <SignInPrompt
        title="Sign in to keep a shopping list"
        description="Your shopping list is saved to your account, so it is ready on every device."
      />
    );
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.container}>
        {/* Header Row */}
        <div style={styles.header}>
          <h1 style={styles.title}>Your Shopping List</h1>

          <div style={styles.actions}>
            {items.length > 0 && (
              <Button
                type="text"
                danger
                icon={<ClearOutlined />}
                onClick={handleClearWithConfirm}
              >
                Clear All
              </Button>
            )}
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setIsModalOpen(true)}
              style={styles.addItemButton}
            >
              Add Item
            </Button>
          </div>
        </div>

        <div role="status">
          {waitingChangeCount > 0 && (
            <p style={styles.waitingNote}>{waitingChangeCount === 1 ? '1 change' : `${waitingChangeCount} changes`} will be sent when you have data.</p>
          )}
        </div>

        {/* Shopping Items List */}
        {items.length > 0 ? (
          <div style={styles.itemsCard}>
            {items.map((item) => (
              <div
                key={item.id}
                style={styles.itemRow}
              >
                <div
                  style={styles.itemLeft}
                  onClick={() => onToggleItem(item.id)}
                >
                  <Checkbox checked={item.checked} />
                  <span style={{ ...styles.itemName, ...(item.checked ? styles.checkedItemName : {}) }}>{item.name}</span>
                </div>

                <div style={styles.itemRight}>
                  {item.quantity && (
                    <span style={{ ...styles.itemQuantity, ...(item.checked ? styles.checkedItemQuantity : {}) }}>{item.quantity}</span>
                  )}
                  <button
                    type="button"
                    style={styles.deleteButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(item.id);
                    }}
                    aria-label="Remove item"
                  >
                    <DeleteOutlined />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={styles.emptyCard}>
            <Empty
              description={isListUnavailable ? 'Your shopping list could not be loaded. It will appear when you have data.' : 'Your shopping list is empty'}
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            >
              <Button
                type="primary"
                onClick={onExploreRecipes}
                style={{ marginTop: 8 }}
              >
                Discover Recipes
              </Button>
            </Empty>
          </div>
        )}

        {/* Tip Banner */}
        <div style={styles.tipBanner}>
          <BulbOutlined style={styles.tipIcon} />
          <div style={styles.tipContent}>
            <span style={styles.tipTitle}>Tip:</span> You can add more items manually
            or automatically generate missing items when viewing a recipe.
          </div>
        </div>
      </div>

      {/* Add Item Modal */}
      <Modal
        title="Add Shopping Item"
        open={isModalOpen}
        onOk={handleCreateItem}
        onCancel={() => setIsModalOpen(false)}
        okText="Add Item"
        destroyOnClose
      >
        <div style={styles.modalFields}>
          <div>
            <label style={styles.modalLabel}>
              Item Name *
            </label>
            <Input
              placeholder="e.g. Olive Oil, Garlic, Butter"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onPressEnter={handleCreateItem}
              autoFocus
            />
          </div>
          <div>
            <label style={styles.modalLabel}>
              Quantity / Size (optional)
            </label>
            <Input
              placeholder="e.g. 500g, 2 bottles, 1 bunch"
              value={newItemQty}
              onChange={(e) => setNewItemQty(e.target.value)}
              onPressEnter={handleCreateItem}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ShoppingListPage;


