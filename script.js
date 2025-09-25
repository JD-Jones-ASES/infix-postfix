class InfixToPostfixConverter {
    constructor() {
        this.infixInput = document.getElementById('infixInput');
        this.convertBtn = document.getElementById('convertBtn');
        this.resolveBtn = document.getElementById('resolveBtn');
        this.nextStepBtn = document.getElementById('nextStepBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.errorMessage = document.getElementById('errorMessage');
        this.conversionSection = document.getElementById('conversionSection');
        this.resolutionSection = document.getElementById('resolutionSection');
        this.infixDisplay = document.getElementById('infixDisplay');
        this.postfixDisplay = document.getElementById('postfixDisplay');
        this.stackDisplay = document.getElementById('stackDisplay');
        this.currentExpression = document.getElementById('currentExpression');
        this.stepDescription = document.getElementById('stepDescription');
        this.finalResult = document.getElementById('finalResult');
        this.resultValue = document.getElementById('resultValue');

        this.postfixTokens = [];
        this.evaluationStack = [];
        this.currentStep = 0;
        this.originalPostfix = '';

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.convertBtn.addEventListener('click', () => this.convertExpression());
        this.resolveBtn.addEventListener('click', () => this.startResolution());
        this.nextStepBtn.addEventListener('click', () => this.nextStep());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.infixInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.convertExpression();
        });
    }

    isOperator(char) {
        return ['+', '-', '*', '/', '^', '(', ')'].includes(char);
    }

    getPrecedence(operator) {
        const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
        return precedence[operator] || 0;
    }

    isRightAssociative(operator) {
        return operator === '^';
    }

    validateExpression(expression) {
        const tokens = this.tokenize(expression);
        let parenthesesCount = 0;
        let previousTokenType = null; // 'number', 'operator', 'openParen', 'closeParen'

        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            
            if (token === '(') {
                parenthesesCount++;
                if (previousTokenType === 'number' || previousTokenType === 'closeParen') {
                    return { valid: false, error: 'Missing operator before opening parenthesis' };
                }
                previousTokenType = 'openParen';
            } else if (token === ')') {
                parenthesesCount--;
                if (parenthesesCount < 0) {
                    return { valid: false, error: 'Mismatched closing parenthesis' };
                }
                if (previousTokenType === 'operator' || previousTokenType === 'openParen') {
                    return { valid: false, error: 'Invalid expression inside parentheses' };
                }
                previousTokenType = 'closeParen';
            } else if (this.isOperator(token)) {
                if (previousTokenType === 'operator' || previousTokenType === 'openParen' || previousTokenType === null) {
                    return { valid: false, error: `Invalid operator placement: ${token}` };
                }
                previousTokenType = 'operator';
            } else if (!isNaN(token)) {
                if (previousTokenType === 'number' || previousTokenType === 'closeParen') {
                    return { valid: false, error: 'Missing operator between numbers' };
                }
                previousTokenType = 'number';
            } else {
                return { valid: false, error: `Invalid character: ${token}` };
            }
        }

        if (parenthesesCount !== 0) {
            return { valid: false, error: 'Mismatched parentheses' };
        }

        if (previousTokenType === 'operator' || previousTokenType === 'openParen') {
            return { valid: false, error: 'Expression cannot end with an operator' };
        }

        return { valid: true };
    }

    tokenize(expression) {
        const tokens = [];
        let currentNumber = '';
        
        for (let i = 0; i < expression.length; i++) {
            const char = expression[i];
            
            if (char === ' ') continue;
            
            if (!isNaN(char) || char === '.') {
                currentNumber += char;
            } else {
                if (currentNumber) {
                    tokens.push(currentNumber);
                    currentNumber = '';
                }
                if (this.isOperator(char)) {
                    tokens.push(char);
                }
            }
        }
        
        if (currentNumber) {
            tokens.push(currentNumber);
        }
        
        return tokens;
    }

    infixToPostfix(infix) {
        const tokens = this.tokenize(infix);
        const output = [];
        const operatorStack = [];

        for (const token of tokens) {
            if (!isNaN(token)) {
                output.push(token);
            } else if (token === '(') {
                operatorStack.push(token);
            } else if (token === ')') {
                while (operatorStack.length > 0 && operatorStack[operatorStack.length - 1] !== '(') {
                    output.push(operatorStack.pop());
                }
                operatorStack.pop(); // Remove the '('
            } else if (this.isOperator(token)) {
                while (
                    operatorStack.length > 0 &&
                    operatorStack[operatorStack.length - 1] !== '(' &&
                    (this.getPrecedence(operatorStack[operatorStack.length - 1]) > this.getPrecedence(token) ||
                     (this.getPrecedence(operatorStack[operatorStack.length - 1]) === this.getPrecedence(token) && 
                      !this.isRightAssociative(token)))
                ) {
                    output.push(operatorStack.pop());
                }
                operatorStack.push(token);
            }
        }

        while (operatorStack.length > 0) {
            output.push(operatorStack.pop());
        }

        return output.join(' ');
    }

    convertExpression() {
        const infixExpression = this.infixInput.value.trim();
        
        if (!infixExpression) {
            this.showError('Please enter an expression');
            return;
        }

        const validation = this.validateExpression(infixExpression);
        if (!validation.valid) {
            this.showError(validation.error);
            return;
        }

        try {
            const postfix = this.infixToPostfix(infixExpression);
            this.displayConversion(infixExpression, postfix);
            this.clearError();
        } catch (error) {
            this.showError('Error converting expression: ' + error.message);
        }
    }

    displayConversion(infix, postfix) {
        this.infixDisplay.textContent = infix;
        this.postfixDisplay.textContent = postfix;
        this.conversionSection.style.display = 'block';
        this.originalPostfix = postfix;
        this.postfixTokens = postfix.split(' ');
    }

    startResolution() {
        this.evaluationStack = [];
        this.currentStep = 0;
        this.resolutionSection.style.display = 'block';
        this.finalResult.style.display = 'none';
        this.updateVisualization();
        this.nextStepBtn.disabled = false;
    }

    nextStep() {
        if (this.currentStep >= this.postfixTokens.length) {
            return;
        }

        const token = this.postfixTokens[this.currentStep];

        if (!isNaN(token)) {
            this.evaluationStack.push(parseFloat(token));
            this.setStepDescription(`Push number ${token} onto the stack`);
        } else if (this.isOperator(token) && token !== '(' && token !== ')') {
            if (this.evaluationStack.length < 2) {
                this.showError('Invalid postfix expression: insufficient operands');
                return;
            }

            const b = this.evaluationStack.pop();
            const a = this.evaluationStack.pop();
            let result;

            switch (token) {
                case '+': result = a + b; break;
                case '-': result = a - b; break;
                case '*': result = a * b; break;
                case '/': 
                    if (b === 0) {
                        this.showError('Division by zero');
                        return;
                    }
                    result = a / b; 
                    break;
                case '^': result = Math.pow(a, b); break;
                default:
                    this.showError(`Unknown operator: ${token}`);
                    return;
            }

            this.evaluationStack.push(result);
            this.setStepDescription(`Apply operator ${token}: ${a} ${token} ${b} = ${result}`);
        }

        this.currentStep++;
        this.updateVisualization();

        if (this.currentStep >= this.postfixTokens.length) {
            this.showFinalResult();
        }
    }

    updateVisualization() {
        // Update stack display
        this.stackDisplay.innerHTML = '';
        this.evaluationStack.forEach(value => {
            const stackItem = document.createElement('div');
            stackItem.className = 'stack-item';
            stackItem.textContent = value;
            this.stackDisplay.appendChild(stackItem);
        });

        // Update current expression
        this.updateCurrentExpression();
    }

    updateCurrentExpression() {
        const expressionHTML = this.postfixTokens.map((token, index) => {
            const isNumber = !isNaN(token);
            const tokenClass = isNumber ? 'token-number' : 'token-operator';
            const currentClass = index === this.currentStep ? ' token-current' : '';
            
            if (index < this.currentStep) {
                return ''; // Hide processed tokens
            }
            
            return `<span class="expression-token ${tokenClass}${currentClass}">${token}</span>`;
        }).join('');
        
        this.currentExpression.innerHTML = expressionHTML || 'Complete!';
    }

    setStepDescription(description) {
        this.stepDescription.textContent = description;
    }

    showFinalResult() {
        if (this.evaluationStack.length === 1) {
            this.resultValue.textContent = this.evaluationStack[0];
            this.finalResult.style.display = 'block';
            this.nextStepBtn.disabled = true;
            this.setStepDescription('Evaluation complete! The final result is on the stack.');
        } else {
            this.showError('Invalid postfix expression: multiple values remaining on stack');
        }
    }

    reset() {
        this.infixInput.value = '';
        this.conversionSection.style.display = 'none';
        this.resolutionSection.style.display = 'none';
        this.finalResult.style.display = 'none';
        this.evaluationStack = [];
        this.currentStep = 0;
        this.postfixTokens = [];
        this.clearError();
    }

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.style.color = 'var(--error-color)';
    }

    clearError() {
        this.errorMessage.textContent = '';
    }
}

// Initialize the application when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new InfixToPostfixConverter();
});