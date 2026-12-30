import { useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowRightOutlined, ArrowUpOutlined, CheckCircleOutlined, HistoryOutlined, MessageOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Drawer, Grid, Input, Spin } from 'antd';
import { ChefHatIcon } from '../components/ChefHatIcon';
import { RecipeCard } from '../components/RecipeCard';
import { UserAvatar } from '../components/UserAvatar';
import type { CookingConversation } from '../types/interfaces/CookingConversation';
import type { CookingChatPageProps } from '../types/interfaces/CookingChatPageProps';
import { culinaryPalette } from '../theme/themeConfig';

const styles: Record<string, CSSProperties> = {
  page: {
    width: '100%',
    height: '100%',
    minHeight: 0,
    overflow: 'hidden',
    background: culinaryPalette.pageBackground
  },
  layout: {
    display: 'flex',
    width: '100%',
    height: '100%',
    minHeight: 0
  },
  sidebar: {
    display: 'flex',
    flex: '0 0 275px',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    padding: '28px 20px',
    overflow: 'hidden',
    background: culinaryPalette.surface,
    borderRight: `1px solid ${culinaryPalette.border}`
  },
  compactBar: {
    display: 'flex',
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '8px 16px',
    background: culinaryPalette.surface,
    borderBottom: `1px solid ${culinaryPalette.border}`
  },
  drawerBody: {
    display: 'flex',
    flexDirection: 'column',
    padding: 16
  },
  newChatButton: {
    width: '100%',
    justifyContent: 'flex-start'
  },
  sidebarDivider: {
    margin: '20px 0',
    border: 'none',
    borderTop: `1px solid ${culinaryPalette.border}`
  },
  sidebarTitle: {
    margin: '0 0 10px',
    color: culinaryPalette.textSecondary,
    fontSize: 14,
    fontWeight: 700
  },
  conversationList: {
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    gap: 6,
    minHeight: 0,
    overflowY: 'auto',
    paddingRight: 4
  },
  conversationButton: {
    flexShrink: 0,
    width: '100%',
    height: 50,
    justifyContent: 'flex-start',
    overflow: 'hidden',
    textAlign: 'left',
    whiteSpace: 'normal'
  },
  activeConversationButton: {
    background: culinaryPalette.successSurface,
    color: culinaryPalette.primary
  },
  chatContent: {
    display: 'flex',
    flex: 1,
    flexDirection: 'column',
    minWidth: 0,
    minHeight: 0,
    overflow: 'hidden'
  },
  conversation: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    padding: '32px'
  },
  compactConversation: {
    padding: 16
  },
  chat: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
    width: '100%',
    maxWidth: 1240,
    margin: '0 auto'
  },
  row: {
    display: 'flex',
    gap: 10,
    alignItems: 'flex-start'
  },
  userRow: {
    justifyContent: 'flex-start'
  },
  assistantRow: {
    justifyContent: 'flex-end'
  },
  assistantContent: {
    width: '82%',
    maxWidth: 1120,
    minWidth: 0
  },
  compactAssistantContent: {
    width: '100%'
  },
  userContent: {
    maxWidth: '70%',
    minWidth: 0
  },
  avatar: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: culinaryPalette.primary,
    color: culinaryPalette.surface
  },
  assistantAvatar: {
    background: 'transparent'
  },
  userAvatar: {
    flexShrink: 0,
    border: `2px solid ${culinaryPalette.border}`
  },
  bubble: {
    maxWidth: '78%',
    padding: '13px 16px',
    borderRadius: 18,
    background: culinaryPalette.surface,
    color: culinaryPalette.textSecondary,
    border: `1px solid ${culinaryPalette.border}`,
    lineHeight: 1.55,
    whiteSpace: 'pre-wrap'
  },
  userBubble: {
    maxWidth: '100%',
    background: culinaryPalette.primary,
    color: culinaryPalette.surface,
    borderColor: culinaryPalette.primary,
    borderBottomLeftRadius: 4,
    overflowWrap: 'anywhere'
  },
  assistantBubble: {
    maxWidth: '100%',
    borderBottomRightRadius: 4
  },
  assistantStatus: {
    marginBottom: 10
  },
  assistantStatusText: {
    display: 'inline-block',
    margin: 0,
    padding: '4px 10px',
    color: culinaryPalette.primary,
    background: culinaryPalette.successSurface,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700
  },
  followUp: {
    width: 'min(100%, 620px)',
    marginTop: 12,
    paddingTop: 12,
    borderTop: `1px solid ${culinaryPalette.border}`,
    whiteSpace: 'normal'
  },
  followUpLabel: {
    margin: '0 0 10px',
    color: culinaryPalette.text,
    fontWeight: 700
  },
  optionGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: 8
  },
  optionButton: {
    height: 'auto',
    minHeight: 42,
    padding: '9px 12px',
    textAlign: 'left',
    whiteSpace: 'normal',
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start'
  },
  selectedOption: {
    background: '#E7F5EC',
    borderColor: culinaryPalette.primary,
    color: culinaryPalette.text
  },
  continueButton: {
    width: '100%',
    marginTop: 10
  },
  findRecipesButton: {
    display: 'flex',
    marginTop: 12
  },
  fallbackChoices: {
    width: 'min(100%, 620px)',
    marginTop: 12,
    paddingTop: 12,
    borderTop: `1px solid ${culinaryPalette.border}`,
    whiteSpace: 'normal'
  },
  fallbackButton: {
    width: '100%',
    height: 'auto',
    minHeight: 42,
    marginTop: 8,
    padding: '9px 12px',
    textAlign: 'left',
    whiteSpace: 'normal',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start'
  },
  recipeList: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: 14,
    width: '100%',
    marginTop: 10
  },
  viewAllButton: {
    marginTop: 10
  },
  chatFooter: {
    flexShrink: 0,
    padding: '16px 32px 24px',
    background: culinaryPalette.pageBackground,
    borderTop: `1px solid ${culinaryPalette.border}`
  },
  compactChatFooter: {
    padding: '10px 16px'
  },
  composer: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    width: '100%',
    maxWidth: 1240,
    margin: '0 auto',
    padding: 10,
    background: culinaryPalette.surface,
    border: `1px solid ${culinaryPalette.border}`,
    borderRadius: 18,
    boxShadow: '0 12px 30px rgba(17, 24, 39, 0.12)'
  },
  input: {
    border: 'none',
    boxShadow: 'none',
    fontSize: 15
  },
  empty: {
    padding: '24px 0',
    color: culinaryPalette.textSecondary,
    lineHeight: 1.6
  },
  error: {
    width: '100%',
    maxWidth: 1240,
    margin: '0 auto 10px',
    padding: '10px 14px',
    borderRadius: 10,
    background: '#FEF2F2',
    color: '#B91C1C',
    border: '1px solid #FECACA'
  }
};

const CookingChatPage = ({ messages, isLoading, error, onSendMessage, onFindRecipes, onStartOver, onSelectRecipe, onViewAllRecipes, onSelectFallback, conversations, activeConversationId, onSelectConversation }: CookingChatPageProps) => {
  const [message, setMessage] = useState('');
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string[]>>({});
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const screens = Grid.useBreakpoint();
  const isCompact = !screens.md;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!message.trim() || isLoading) {
      return;
    }

    onSendMessage(message.trim());
    setMessage('');
  };

  const handleSelectConversation = (conversation: CookingConversation) => {
    setIsHistoryOpen(false);
    onSelectConversation(conversation);
  };

  const toggleOption = (messageId: string, option: string) => {
    setSelectedOptions((previous) => {
      const selectedForMessage = previous[messageId] ?? [];
      const nextSelection = selectedForMessage.includes(option)
        ? selectedForMessage.filter((selected) => selected !== option)
        : [...selectedForMessage, option];

      return { ...previous, [messageId]: nextSelection };
    });
  };

  const submitOptions = (messageId: string) => {
    const choices = selectedOptions[messageId] ?? [];
    if (choices.length === 0) return;

    onSendMessage(`My choices: ${choices.join(', ')}.`);
  };

  const conversationList = conversations.length > 0 && (
    <div style={styles.conversationList}>
      {conversations.map((conversation) => (
        <Button
          key={conversation.id}
          type="text"
          icon={<MessageOutlined />}
          onClick={() => handleSelectConversation(conversation)}
          style={{ ...styles.conversationButton, ...(conversation.id === activeConversationId ? styles.activeConversationButton : {}) }}
        >
          {conversation.title}
        </Button>
      ))}
    </div>
  );

  return (
    <section style={styles.page}>
      <div style={styles.layout}>
        {!isCompact && (
          <aside
            style={styles.sidebar}
            aria-label="Recent chats"
          >
            <Button type="primary" icon={<PlusOutlined />} onClick={onStartOver} style={styles.newChatButton}>New chat</Button>
            <hr style={styles.sidebarDivider} />
            <h2 style={styles.sidebarTitle}>Recent chats</h2>
            {conversationList}
          </aside>
        )}

        <div style={styles.chatContent}>
          {isCompact && (
            <div style={styles.compactBar}>
              <Button
                type="text"
                icon={<HistoryOutlined />}
                onClick={() => setIsHistoryOpen(true)}
              >
                Recent chats
              </Button>
              <Button
                type="text"
                icon={<PlusOutlined />}
                onClick={onStartOver}
              >
                New chat
              </Button>
            </div>
          )}
          <div style={{ ...styles.conversation, ...(isCompact ? styles.compactConversation : {}) }}>
            <div style={styles.chat} aria-live="polite">
              {messages.length === 0 && (
                <p style={styles.empty}>Ask me anything about cooking, or tell me which ingredients you have. I&apos;ll find recipes whenever you ask.</p>
              )}

              {messages.map((chatMessage, messageIndex) => {
                const isUser = chatMessage.role === 'user';
                const canAnswerFollowUp = !isUser && messageIndex === messages.length - 1 && Boolean(chatMessage.followUpOptions?.length);
                const canFindRecipes = !isUser && messageIndex === messages.length - 1 && Boolean(chatMessage.offerRecipeSearch);
                const canChooseFallback = !isUser && messageIndex === messages.length - 1 && Boolean(chatMessage.fallbackOptions?.length);
                const selectedForMessage = selectedOptions[chatMessage.id] ?? [];

                return (
                  <div key={chatMessage.id} style={{ ...styles.row, ...(isUser ? styles.userRow : styles.assistantRow) }}>
                    {isUser && (
                      <UserAvatar
                        size={34}
                        style={styles.userAvatar}
                      />
                    )}
                    <div style={isUser ? styles.userContent : { ...styles.assistantContent, ...(isCompact ? styles.compactAssistantContent : {}) }}>
                      {!isUser && (
                        <div style={styles.assistantStatus}>
                          <p style={styles.assistantStatusText}>{chatMessage.recipes?.length ? `${chatMessage.recipes.length} matching ${chatMessage.recipes.length === 1 ? 'recipe' : 'recipes'} found` : 'AI response'}</p>
                        </div>
                      )}
                      <div style={{ ...styles.bubble, ...(isUser ? styles.userBubble : styles.assistantBubble) }}>
                        {chatMessage.content}
                        {canAnswerFollowUp && (
                          <div style={styles.followUp}>
                            <p style={styles.followUpLabel}>Choose anything you have or prefer:</p>
                            <div style={styles.optionGrid}>
                              {chatMessage.followUpOptions?.map((option) => {
                                const isSelected = selectedForMessage.includes(option);
  
                                return (
                                  <Button
                                    key={option}
                                    onClick={() => toggleOption(chatMessage.id, option)}
                                    disabled={isLoading}
                                    icon={<CheckCircleOutlined />}
                                    style={{ ...styles.optionButton, ...(isSelected ? styles.selectedOption : {}) }}
                                  >
                                    {option}
                                  </Button>
                                );
                              })}
                            </div>
                            <Button type="primary" onClick={() => submitOptions(chatMessage.id)} disabled={isLoading || selectedForMessage.length === 0} style={styles.continueButton}>
                              Continue with my choices
                            </Button>
                          </div>
                        )}
                        {canFindRecipes && (
                          <Button
                            type="primary"
                            icon={<SearchOutlined />}
                            disabled={isLoading}
                            onClick={onFindRecipes}
                            style={styles.findRecipesButton}
                          >
                            Find recipes
                          </Button>
                        )}
                        {canChooseFallback && (
                          <div style={styles.fallbackChoices}>
                            <p style={styles.followUpLabel}>Choose how you would like to continue:</p>
                            {chatMessage.fallbackOptions?.map((option) => (
                              <Button key={option.id} disabled={isLoading} onClick={() => onSelectFallback(option)} style={styles.fallbackButton}>
                                {option.label}
                              </Button>
                            ))}
                          </div>
                        )}
                      </div>
                      {chatMessage.recipes && chatMessage.recipes.length > 0 && (
                        <>
                          <div style={styles.recipeList}>
                            {chatMessage.recipes.slice(0, 5).map((recipe) => (
                              <div key={recipe.id}>
                                <RecipeCard recipe={recipe} onSelect={onSelectRecipe} />
                              </div>
                            ))}
                          </div>
                          {chatMessage.recipes.length > 5 && (
                            <Button type="link" icon={<ArrowRightOutlined />} iconPosition="end" onClick={() => onViewAllRecipes(chatMessage.recipes ?? [])} style={styles.viewAllButton}>
                              View all {chatMessage.recipes.length} recipes
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                    {!isUser && <span style={{ ...styles.avatar, ...styles.assistantAvatar }}><ChefHatIcon /></span>}
                  </div>
                );
              })}

              {isLoading && (
                <div style={{ ...styles.row, ...styles.assistantRow }}>
                  <div style={styles.bubble}><Spin size="small" /> <span style={{ marginLeft: 8 }}>Thinking about your meal...</span></div>
                  <span style={{ ...styles.avatar, ...styles.assistantAvatar }}><ChefHatIcon /></span>
                </div>
              )}
            </div>
          </div>

          <footer style={{ ...styles.chatFooter, ...(isCompact ? styles.compactChatFooter : {}) }}>
            {error && <div style={styles.error}>{error}</div>}
            <form style={styles.composer} onSubmit={handleSubmit}>
              <Input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder={isCompact ? 'Ask or list ingredients...' : 'Ask a cooking question or tell me what you have...'}
                disabled={isLoading}
                style={styles.input}
              />
              <Button type="primary" htmlType="submit" disabled={!message.trim() || isLoading} icon={<ArrowUpOutlined />} aria-label="Send message" />
            </form>
          </footer>
        </div>
      </div>

      <Drawer
        title="Recent chats"
        placement="left"
        width="min(320px, 86vw)"
        open={isCompact && isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        styles={{ body: styles.drawerBody }}
      >
        {conversationList || <p style={styles.empty}>Your past chats will appear here.</p>}
      </Drawer>
    </section>
  );
};

export default CookingChatPage;
