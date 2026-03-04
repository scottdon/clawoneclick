import React, { useState } from 'react';

interface HelpTopic {
  id: string;
  title: string;
  content: string;
}

interface HelpSystemProps {
  isOpen: boolean;
  onClose: () => void;
}

const HelpSystem: React.FC<HelpSystemProps> = ({ isOpen, onClose }) => {
  const [activeTopic, setActiveTopic] = useState<string>('getting-started');

  const helpTopics: HelpTopic[] = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      content: `## Welcome to ClawOneClick!

ClawOneClick is a one-click installer that makes it easy to run OpenClaw on your computer.

### Quick Setup
1. **Installation**: Run the installer and choose your installation directory
2. **Models**: Llama 3.2 3B will be downloaded automatically
3. **Configuration**: Default settings work for most users
4. **First Chat**: Click "Start Chatting" to begin

### System Requirements
- Windows 10/11, macOS 11+, or Linux with glibc 2.29+
- 4GB RAM minimum, 8GB recommended
- 10GB free disk space
- Internet connection for initial setup

Need help? Check the troubleshooting section or contact support.`
    },
    {
      id: 'chat-usage',
      title: 'Using the Chat Interface',
      content: `## How to Use the Chat

The chat interface lets you talk to Llama 3.2 3B, a local AI model that runs entirely on your computer.

### Features
- **Local Processing**: Your conversations stay private
- **No Internet Required**: Works offline after setup
- **Multiple Topics**: Ask about coding, writing, research, etc.
- **Context Window**: 128K tokens - can handle long conversations

### Tips
- Be specific with your questions
- Ask for explanations if something isn't clear
- Try different phrasing if you don't get the answer you want
- Use clear formatting for code or structured requests

### Example Prompts
- "Help me write a Python function to sort a list"
- "Explain quantum computing in simple terms"
- "What are the best practices for React components?"
- "Create a meal plan for weight loss"`
    },
    {
      id: 'skills',
      title: 'Skills & Add-ons',
      content: `## Skill Marketplace

Skills extend ClawOneClick's capabilities with specialized tools.

### Installing Skills
1. Go to Settings → Skills
2. Browse available skills
3. Click "Install" on any skill
4. The skill will be downloaded and configured automatically

### Available Skills
- **SEO Quick Fix**: Automate SEO improvements
- **Email Finder**: Find and verify email addresses
- **GitHub Integration**: Manage issues and PRs
- **PDF Toolkit**: Create and edit PDF documents
- **Docker Assistant**: Manage containers
- **Weather Checker**: Get weather forecasts
- **Google Workspace**: Manage Gmail, Calendar, Drive

### Skill Updates
Skills receive automatic updates when available.`
    },
    {
      id: 'subscription',
      title: 'Subscription & Licensing',
      content: `## Subscription Plans

ClawOneClick offers three tiers:

### Free Tier
- Local Llama 3.2 3B model
- Basic chat interface
- 7-day Pro trial
- Community support

### Pro Tier ($15/month)
- All Free features plus:
- Cost Optimizer (save on API costs)
- Skill Marketplace access
- Priority support
- Usage analytics
- Multi-agent tools

### Enterprise Tier ($49/month)
- All Pro features plus:
- Team management
- Custom integrations
- Dedicated support
- SLA guarantee

### Trial System
New users get a 7-day Pro trial with full access to all features.`
    },
    {
      id: 'cost-optimizer',
      title: 'Cost Optimizer',
      content: `## Smart Cost Optimization

The Cost Optimizer helps you save money on AI API usage.

### How It Works
1. **Tracks API Calls**: Records usage by provider
2. **Calculates Costs**: Real-time cost calculation
3. **Smart Routing**: Chooses local vs cloud based on task complexity
4. **Budget Alerts**: Warns when approaching limits

### Providers Supported
- **Local**: Llama 3.2 3B (free)
- **OpenAI**: GPT-4o, GPT-4o Mini
- **Anthropic**: Claude Sonnet/Opus/Flash
- **Google**: Gemini Pro/Flash
- **DeepSeek**: Chat and R1
- **xAI**: Grok 3 and Vision

### Settings
- Budget limit per month
- Auto-switch enabled/disabled
- Preferred providers for different task types`
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting',
      content: `## Common Issues & Solutions

### Installation Fails
- Check your internet connection
- Verify you have 10GB free disk space
- Ensure you have write permissions
- Try running as administrator (Windows)

### Chat Not Working
- Restart the application
- Check if Ollama is running (system tray)
- Verify model is downloaded (Settings → Models)
- Try a different model

### Performance Issues
- Close other applications
- Check system resources (Task Manager)
- Reduce context length in settings
- Use lighter model (Llama 3.2 3B)

### Updates Not Installing
- Check your firewall settings
- Ensure you have write permissions
- Manually download from website
- Contact support if issue persists

### Still Stuck?
Contact support at support@openclick.ai or visit our Discord community.`
    }
  ];

  const activeTopicData = helpTopics.find(topic => topic.id === activeTopic);

  if (!isOpen) return null;

  return (
    <div className="help-overlay">
      <div className="help-container">
        <div className="help-header">
          <div className="help-title">
            <span className="help-icon">📚</span>
            <span>Help & Documentation</span>
          </div>
          <button className="help-close" onClick={onClose}>×</button>
        </div>
        
        <div className="help-content">
          <div className="help-sidebar">
            <div className="help-nav">
              {helpTopics.map(topic => (
                <button
                  key={topic.id}
                  className={`help-nav-item ${activeTopic === topic.id ? 'active' : ''}`}
                  onClick={() => setActiveTopic(topic.id)}
                >
                  {topic.title}
                </button>
              ))}
            </div>
          </div>
          
          <div className="help-main">
            <h2 className="help-topic-title">{activeTopicData?.title}</h2>
            <div className="help-topic-content">
              {activeTopicData?.content.split('\n').map((line, i) => {
                if (line.startsWith('## ')) {
                  return <h3 key={i}>{line.substring(3)}</h3>;
                } else if (line.startsWith('### ')) {
                  return <h4 key={i}>{line.substring(4)}</h4>;
                } else if (line.startsWith('- **')) {
                  const text = line.substring(4);
                  const parts = text.split('**: ');
                  return (
                    <p key={i} className="help-feature-item">
                      <strong>{parts[0]}</strong>{parts[1]}
                    </p>
                  );
                } else if (line.startsWith('- ')) {
                  return <p key={i} className="help-list-item">{line.substring(2)}</p>;
                } else if (line.startsWith('**')) {
                  const text = line.substring(2, line.length - 2);
                  return <strong key={i}>{text}</strong>;
                } else if (line.trim() === '') {
                  return <br key={i} />;
                } else {
                  return <p key={i}>{line}</p>;
                }
              })}
            </div>
          </div>
        </div>
        
        <div className="help-footer">
          <div className="help-support">
            Need more help? <a href="#" onClick={() => setActiveTopic('troubleshooting')}>Contact Support</a>
          </div>
          <div className="help-version">
            ClawOneClick v0.1.0
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpSystem;
