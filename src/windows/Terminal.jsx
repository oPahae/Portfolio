import { useState, useRef, useEffect } from "react";
import { socials, achievements, SKILLS } from "../utils/constants";

const Terminal = ({ active, setPage }) => {
  const [saved] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("pahae.term")) || {};
    } catch {
      return {};
    }
  });
  const [history, setHistory] = useState(
    saved.history || [
      {
        type: "system",
        content:
          'Terminal PAHAE v1.0.0 - Type "help" to see available commands',
      },
      {
        type: "warning",
        content: '⚠️ Terminal locked. Enter "sudo pahae -u root -p" to unlock',
      },
    ],
  );
  const [currentCommand, setCurrentCommand] = useState(saved.input || "");
  const [isUnlocked, setIsUnlocked] = useState(saved.unlocked || false);
  const [commandHistory, setCommandHistory] = useState(saved.commands || []);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState([]);
  const inputRef = useRef(null);
  const terminalRef = useRef(null);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTo({
        top: terminalRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [history]);

  useEffect(() => {
    if (!currentCommand.trim()) {
      setSuggestions([]);
      return;
    }

    const allCommands = [
      "help",
      "sudo pahae -u root -p",
      ...(isUnlocked
        ? [
            "sudo whoami",
            "sudo whoami -s",
            "sudo path",
            "sudo path -p",
            "sudo skills",
            "sudo docs",
            "sudo projects",
            "sudo feedbacks",
            "sudo contact",
            "sudo exit",
            "clear",
            "cls",
            "ping pahae",
          ]
        : []),
    ];

    const filtered = allCommands.filter((cmd) =>
      cmd.toLowerCase().includes(currentCommand.toLowerCase()),
    );

    setSuggestions(filtered.slice(0, 3));
  }, [currentCommand, isUnlocked]);

  const commands = {
    help: () => ({
      type: "output",
      content: (
        <div className="space-y-2">
          <div className="text-cyan-400 font-semibold mb-3">
            Available commands:
          </div>
          <div className="ml-4 space-y-1">
            <div>
              <span className="text-green-400">help</span> - Show help
            </div>
            <div>
              <span className="text-green-400">sudo pahae -u root -p</span> -
              Unlock the terminal
            </div>
            {isUnlocked && (
              <>
                <div>
                  <span className="text-green-400">sudo whoami</span> - Show
                  personal information
                </div>
                <div>
                  <span className="text-green-400">sudo whoami -s</span> - Show
                  social links
                </div>
                <div>
                  <span className="text-green-400">sudo path</span> - Show
                  education
                </div>
                <div>
                  <span className="text-green-400">sudo path -p</span> - Show
                  education summary
                </div>
                <div>
                  <span className="text-green-400">sudo skills</span> - Show
                  technical skills
                </div>
                <div>
                  <span className="text-green-400">sudo docs</span> - Open
                  documents
                </div>
                <div>
                  <span className="text-green-400">sudo projects</span> - Open
                  projects
                </div>
                <div>
                  <span className="text-green-400">sudo feedbacks</span> - Open
                  testimonials
                </div>
                <div>
                  <span className="text-green-400">sudo contact</span> - Contact
                  page
                </div>
                <div>
                  <span className="text-green-400">sudo exit</span> - Return to
                  the desktop
                </div>
                <div>
                  <span className="text-green-400">clear</span> /{" "}
                  <span className="text-green-400">cls</span> - Clear the
                  terminal
                </div>
                <div>
                  <span className="text-green-400">ping pahae</span> - Open
                  LinkedIn
                </div>
              </>
            )}
          </div>
          <div className="text-yellow-400 mt-3 text-sm">
            💡 Use ↑ and ↓ to browse command history
          </div>
        </div>
      ),
    }),
    "sudo pahae -u root -p": () => {
      setIsUnlocked(true);
      return {
        type: "success",
        content: "✓ Terminal unlocked. All commands are available.",
      };
    },
    "sudo whoami": () => ({
      type: "output",
      content: (
        <div className="space-y-2">
          <div className="text-cyan-400 font-bold text-lg">
            LAMRISSI Bahaa-eddine
          </div>
          <div className="text-gray-300">
            📚 Master’s student in Computer Systems and Networks
          </div>
          <div className="text-gray-300">🏫 FST Settat, Morocco</div>
        </div>
      ),
    }),
    "sudo whoami -s": () => ({
      type: "output",
      content: (
        <div className="space-y-3">
          <div className="text-cyan-400 font-semibold mb-2">Social links:</div>
          {socials.map((social, index) => (
            <div key={index} className="ml-4 flex items-center gap-3">
              <social.icon className="text-green-400"></social.icon>
              <a
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline"
              >
                {social.name}
              </a>
            </div>
          ))}
        </div>
      ),
    }),
    "sudo path": () => ({
      type: "output",
      content: (
        <div className="space-y-4">
          <div className="text-cyan-400 font-semibold mb-3">Education:</div>
          {achievements.map((achievement, index) => (
            <div
              key={index}
              className="ml-4 border-l-2 border-cyan-500 pl-4 pb-4"
            >
              <div className="text-green-400 font-semibold">
                {achievement.title}
              </div>
              <div className="text-gray-300">{achievement.company_name}</div>
              <div className="text-yellow-400 text-sm">{achievement.date}</div>
              <div className="mt-2 space-y-1">
                {achievement.points.map((point, idx) => (
                  <div key={idx} className="text-gray-400 text-sm">
                    • {point.semester}:{" "}
                    <span className="text-green-400">{point.credential}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ),
    }),
    "sudo path -p": () => ({
      type: "output",
      content: (
        <div className="space-y-2">
          <div className="text-cyan-400 font-semibold mb-2">
            Education summary:
          </div>
          {achievements.map((achievement, index) => (
            <div key={index} className="ml-4">
              <span className="text-green-400">{achievement.title}</span>
              <span className="text-gray-400">
                {" "}
                - {achievement.company_name}
              </span>
              <span className="text-yellow-400 text-sm">
                {" "}
                ({achievement.date})
              </span>
            </div>
          ))}
        </div>
      ),
    }),
    "sudo skills": () => ({
      type: "output",
      content: (
        <div className="space-y-3">
          <div className="text-cyan-400 font-semibold mb-3">
            Technical skills:
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Object.values(SKILLS).map((skill) => (
              <div
                key={skill.id}
                className="flex items-start gap-3 bg-gray-800/50 p-3 rounded border border-gray-700"
              >
                <img src={skill.icon} alt={skill.name} className="w-8 h-8" />
                <div className="flex-1">
                  <div className="text-green-400 font-semibold">
                    {skill.label}
                  </div>
                  <div className="text-gray-400 text-sm">
                    {skill.shortDescription}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    }),
    "sudo docs": () => {
      setPage("Docs");
      return {
        type: "success",
        content: "→ Opening documents...",
      };
    },
    "sudo projects": () => {
      setPage("Projects");
      return { type: "success", content: "→ Opening projects..." };
    },
    "sudo feedbacks": () => {
      setPage("Feedbacks");
      return { type: "success", content: "→ Opening testimonials..." };
    },
    "sudo contact": () => {
      setPage("Contact");
      return { type: "success", content: "→ Opening contact..." };
    },
    "sudo exit": () => {
      setPage("");
      return { type: "success", content: "→ Return to the desktop..." };
    },
    clear: () => {
      setHistory([
        {
          type: "system",
          content:
            'Terminal PAHAE v1.0.0 - Type "help" to see available commands',
        },
        { type: "success", content: "✓ Terminal cleared." },
      ]);
      return null;
    },
    cls: () => {
      setHistory([
        {
          type: "system",
          content:
            'Terminal PAHAE v1.0.0 - Type "help" to see available commands',
        },
        { type: "success", content: "✓ Terminal cleared." },
      ]);
      return null;
    },
    "ping pahae": () => {
      window.open(
        "https://www.linkedin.com/in/bahaa-eddine-lamrissi-81366528a?originalSubdomain=ma",
        "_blank",
      );
      return {
        type: "success",
        content: "🔗 Opening LinkedIn in a new tab…",
      };
    },
  };

  const readOnly = [
    "help",
    "sudo whoami",
    "sudo whoami -s",
    "sudo path",
    "sudo path -p",
    "sudo skills",
  ];
  useEffect(() => {
    const compact = history.slice(-120).map((line, index) => {
      if (typeof line.content === "string") return line;
      return {
        type: line.type,
        display:
          line.display ||
          history[history.length - Math.min(history.length, 120) + index - 1]
            ?.content,
      };
    });
    try {
      sessionStorage.setItem(
        "pahae.term",
        JSON.stringify({
          history: compact,
          commands: commandHistory.slice(-100),
          unlocked: isUnlocked,
          input: currentCommand,
        }),
      );
    } catch {}
  }, [history, isUnlocked, commandHistory, currentCommand]);
  const executeCommand = (cmd) => {
    const trimmedCmd = cmd.trim();

    setHistory((prev) => [...prev, { type: "command", content: trimmedCmd }]);

    if (trimmedCmd) {
      setCommandHistory((prev) => [...prev, trimmedCmd]);
      setHistoryIndex(-1);
    }

    if (trimmedCmd === "help" || trimmedCmd === "") {
      if (trimmedCmd === "help") {
        setHistory((prev) => [...prev, commands.help()]);
      }
      return;
    }

    if (trimmedCmd === "sudo pahae -u root -p") {
      setHistory((prev) => [...prev, commands["sudo pahae -u root -p"]()]);
      return;
    }

    if (trimmedCmd === "clear" || trimmedCmd === "cls") {
      setHistory((prev) => {
        const newHistory = commands[trimmedCmd]();
        return newHistory ? [...prev, newHistory] : prev;
      });
      return;
    }

    if (trimmedCmd === "ping pahae") {
      setHistory((prev) => [...prev, commands["ping pahae"]()]);
      return;
    }

    if (!isUnlocked) {
      setHistory((prev) => [
        ...prev,
        {
          type: "error",
          content:
            '✗ Terminal locked. Enter "sudo pahae -u root -p" to unlock.',
        },
      ]);
      return;
    }

    if (Object.hasOwn(commands, trimmedCmd)) {
      const response = commands[trimmedCmd]();
      if (response) {
        setHistory((prev) => [...prev, response]);
      }
    } else {
      setHistory((prev) => [
        ...prev,
        {
          type: "error",
          content: `✗ Unknown command: "${trimmedCmd}". Type "help" to see available commands.`,
        },
      ]);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      executeCommand(currentCommand);
      setCurrentCommand("");
      setSuggestions([]);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex =
          historyIndex === -1
            ? commandHistory.length - 1
            : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setCurrentCommand(commandHistory[newIndex]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex !== -1) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setCurrentCommand("");
        } else {
          setHistoryIndex(newIndex);
          setCurrentCommand(commandHistory[newIndex]);
        }
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (suggestions.length > 0) {
        setCurrentCommand(suggestions[0]);
      }
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setCurrentCommand(suggestion);
    setSuggestions([]);
    inputRef.current.focus();
  };

  const getLineClass = (type) => {
    switch (type) {
      case "command":
        return "text-white";
      case "output":
        return "text-gray-300";
      case "error":
        return "text-red-400";
      case "success":
        return "text-green-400";
      case "warning":
        return "text-yellow-400";
      case "system":
        return "text-cyan-400";
      default:
        return "text-gray-400";
    }
  };

  return (
    <div className="w-full h-full bg-black overflow-hidden">
      <div
        ref={terminalRef}
        className="p-4 h-full overflow-y-auto font-mono text-sm"
        onClick={() => inputRef.current?.focus()}
      >
        {history.map((line, index) => (
          <div key={index} className={`mb-2 ${getLineClass(line.type)}`}>
            {line.type === "command" && (
              <span className="text-green-400">pahae@terminal:~$ </span>
            )}
            {readOnly.includes(line.display)
              ? commands[line.display]().content
              : line.content}
          </div>
        ))}

        {suggestions.length > 0 && (
          <div className="ml-8 mb-2 text-gray-400 text-xs">
            {suggestions.map((suggestion, index) => (
              <div
                key={index}
                className="cursor-pointer hover:text-white"
                onClick={() => handleSuggestionClick(suggestion)}
              >
                {suggestion}
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center">
          <span className="text-green-400 mr-2">pahae@terminal:~$</span>
          <input
            ref={inputRef}
            type="text"
            value={currentCommand}
            onChange={(e) => setCurrentCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent outline-none text-white caret-white"
            autoFocus={active}
            spellCheck="false"
          />
        </div>
      </div>
    </div>
  );
};

export default Terminal;
