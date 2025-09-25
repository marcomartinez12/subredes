class SubnetCalculator {
    constructor() {
        this.initializeEventListeners();
        this.animationDelay = 400;
    }

    initializeEventListeners() {
        const calculateBtn = document.getElementById('calculate-btn');
        const helpBtn = document.getElementById('help-btn');
        const modal = document.getElementById('help-modal');
        const closeBtn = document.querySelector('.close');

        calculateBtn.addEventListener('click', () => this.calculateSubnets());
        helpBtn.addEventListener('click', () => modal.style.display = 'block');
        closeBtn.addEventListener('click', () => modal.style.display = 'none');
        
        window.addEventListener('click', (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });

        // Calcular automáticamente cuando cambien los valores
        document.getElementById('network-ip').addEventListener('input', () => this.debounceCalculate());
        document.getElementById('subnet-mask').addEventListener('change', () => this.calculateSubnets());
        document.getElementById('subnets-needed').addEventListener('input', () => this.debounceCalculate());
    }

    debounceCalculate() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => this.calculateSubnets(), 500);
    }

    calculateSubnets() {
        try {
            const networkIP = document.getElementById('network-ip').value;
            const subnetMask = parseInt(document.getElementById('subnet-mask').value);
            const subnetsNeeded = parseInt(document.getElementById('subnets-needed').value);

            if (!this.validateInputs(networkIP, subnetMask, subnetsNeeded)) {
                return;
            }

            const calculation = this.performCalculation(networkIP, subnetMask, subnetsNeeded);
            this.displaySteps(calculation);
            this.displayVisualization(calculation);
            this.displayResults(calculation);

        } catch (error) {
            this.showError('Error en el cálculo: ' + error.message);
        }
    }

    validateInputs(networkIP, subnetMask, subnetsNeeded) {
        const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
        
        if (!ipRegex.test(networkIP)) {
            this.showError('Formato de IP inválido');
            return false;
        }

        const octets = networkIP.split('.').map(Number);
        if (octets.some(octet => octet < 0 || octet > 255)) {
            this.showError('Los octetos deben estar entre 0 y 255');
            return false;
        }

        if (subnetsNeeded < 2 || subnetsNeeded > 256) {
            this.showError('El número de subredes debe estar entre 2 y 256');
            return false;
        }

        return true;
    }

    performCalculation(networkIP, originalMask, subnetsNeeded) {
        const bitsNeeded = Math.ceil(Math.log2(subnetsNeeded));
        const newMask = originalMask + bitsNeeded;
        const hostsPerSubnet = Math.pow(2, 32 - newMask) - 2;
        const subnetIncrement = Math.pow(2, 32 - newMask);

        const subnets = [];
        const baseIP = this.ipToNumber(networkIP);

        for (let i = 0; i < subnetsNeeded; i++) {
            const subnetAddress = baseIP + (i * subnetIncrement);
            const broadcastAddress = subnetAddress + subnetIncrement - 1;
            const firstHost = subnetAddress + 1;
            const lastHost = broadcastAddress - 1;

            subnets.push({
                id: i + 1,
                network: this.numberToIP(subnetAddress),
                mask: `/${newMask}`,
                maskDecimal: this.cidrToDecimal(newMask),
                firstHost: this.numberToIP(firstHost),
                lastHost: this.numberToIP(lastHost),
                broadcast: this.numberToIP(broadcastAddress),
                hosts: hostsPerSubnet
            });
        }

        return {
            originalNetwork: networkIP,
            originalMask: originalMask,
            subnetsNeeded,
            bitsNeeded,
            newMask,
            hostsPerSubnet,
            subnets,
            totalHosts: hostsPerSubnet * subnetsNeeded,
            subnetIncrement,
            originalMaskDecimal: this.cidrToDecimal(originalMask),
            newMaskDecimal: this.cidrToDecimal(newMask)
        };
    }

    displaySteps(calculation) {
        const container = document.getElementById('steps-container');
        container.innerHTML = '';

        const steps = [
            {
                title: '🎯 Paso 1: Análisis de la Red Original',
                content: `
                    <p><strong>📍 Red de partida:</strong> ${calculation.originalNetwork}/${calculation.originalMask}</p>
                    <p><strong>🎭 Máscara original:</strong> ${calculation.originalMaskDecimal}</p>
                    <p><strong>🎯 Objetivo:</strong> Dividir en ${calculation.subnetsNeeded} subredes</p>
                    <div class="step-explanation">
                        <p><strong>💡 ¿Qué significa esto?</strong></p>
                        <p>Tenemos una red con máscara /${calculation.originalMask}, lo que significa que los primeros ${calculation.originalMask} bits identifican la red y los restantes ${32 - calculation.originalMask} bits identifican los hosts.</p>
                        <p><strong>Hosts disponibles originalmente:</strong> 2^${32 - calculation.originalMask} - 2 = ${Math.pow(2, 32 - calculation.originalMask) - 2} hosts</p>
                    </div>
                `
            },
            {
                title: '🧮 Paso 2: Cálculo de Bits para Subredes',
                content: `
                    <p><strong>🎯 Subredes necesarias:</strong> ${calculation.subnetsNeeded}</p>
                    <div class="step-formula">
                        <strong>Fórmula:</strong> Bits necesarios = ⌈log₂(subredes)⌉
                        <br><strong>Cálculo:</strong> ⌈log₂(${calculation.subnetsNeeded})⌉ = ⌈${Math.log2(calculation.subnetsNeeded).toFixed(2)}⌉ = ${calculation.bitsNeeded} bits
                    </div>
                    <div class="step-explanation">
                        <p><strong>💡 ¿Por qué esta fórmula?</strong></p>
                        <p>Con n bits podemos crear 2^n combinaciones diferentes. Para ${calculation.subnetsNeeded} subredes necesitamos al menos ${calculation.bitsNeeded} bits porque:</p>
                        <ul>
                            <li>Con ${calculation.bitsNeeded - 1} bits: 2^${calculation.bitsNeeded - 1} = ${Math.pow(2, calculation.bitsNeeded - 1)} subredes (insuficiente)</li>
                            <li>Con ${calculation.bitsNeeded} bits: 2^${calculation.bitsNeeded} = ${Math.pow(2, calculation.bitsNeeded)} subredes (suficiente)</li>
                        </ul>
                    </div>
                `
            },
            {
                title: '🎭 Paso 3: Nueva Máscara de Subred',
                content: `
                    <div class="step-formula">
                        <strong>Nueva máscara CIDR:</strong> /${calculation.originalMask} + ${calculation.bitsNeeded} = /${calculation.newMask}
                        <br><strong>Nueva máscara decimal:</strong> ${calculation.newMaskDecimal}
                    </div>
                    <div class="step-explanation">
                        <p><strong>💡 Representación binaria:</strong></p>
                        <div class="binary-representation">
                            <p><strong>Máscara original (/${calculation.originalMask}):</strong></p>
                            <code>${this.getMaskBinary(calculation.originalMask)}</code>
                            <p><strong>Nueva máscara (/${calculation.newMask}):</strong></p>
                            <code>${this.getMaskBinary(calculation.newMask)}</code>
                        </div>
                        <p>Los ${calculation.bitsNeeded} bits adicionales se "roban" de la parte de hosts para crear las subredes.</p>
                    </div>
                `
            },
            {
                title: '👥 Paso 4: Hosts por Subred',
                content: `
                    <div class="step-formula">
                        <strong>Fórmula:</strong> Hosts = 2^(bits de host) - 2
                        <br><strong>Bits de host:</strong> 32 - ${calculation.newMask} = ${32 - calculation.newMask} bits
                        <br><strong>Cálculo:</strong> 2^${32 - calculation.newMask} - 2 = ${Math.pow(2, 32 - calculation.newMask)} - 2 = ${calculation.hostsPerSubnet} hosts
                    </div>
                    <div class="step-explanation">
                        <p><strong>💡 ¿Por qué restamos 2?</strong></p>
                        <ul>
                            <li><strong>-1:</strong> Dirección de red (primera dirección, no asignable a hosts)</li>
                            <li><strong>-1:</strong> Dirección de broadcast (última dirección, para comunicación a todos)</li>
                        </ul>
                        <p><strong>Comparación:</strong></p>
                        <p>• Red original: ${Math.pow(2, 32 - calculation.originalMask) - 2} hosts</p>
                        <p>• Cada subred: ${calculation.hostsPerSubnet} hosts</p>
                    </div>
                `
            },
            {
                title: '📊 Paso 5: Incremento entre Subredes',
                content: `
                    <div class="step-formula">
                        <strong>Incremento:</strong> 2^(bits de host) = 2^${32 - calculation.newMask} = ${calculation.subnetIncrement}
                    </div>
                    <div class="step-explanation">
                        <p><strong>💡 ¿Qué significa el incremento?</strong></p>
                        <p>Es la diferencia entre las direcciones de red de subredes consecutivas. Nos dice cada cuántas direcciones IP comienza una nueva subred.</p>
                        <p><strong>Ejemplo con nuestros datos:</strong></p>
                        <ul>
                            <li>Subred 1: ${calculation.subnets[0]?.network}</li>
                            <li>Subred 2: ${calculation.subnets[1]?.network} (diferencia de ${calculation.subnetIncrement})</li>
                            ${calculation.subnets[2] ? `<li>Subred 3: ${calculation.subnets[2].network} (diferencia de ${calculation.subnetIncrement})</li>` : ''}
                        </ul>
                    </div>
                `
            },
            {
                title: '🔢 Paso 6: Cálculo de Direcciones de Subred',
                content: `
                    <p><strong>🏁 Proceso para cada subred:</strong></p>
                    <div class="step-explanation">
                        <p><strong>Para la Subred n (empezando desde 0):</strong></p>
                        <ol>
                            <li><strong>Dirección de red:</strong> IP_base + (n × ${calculation.subnetIncrement})</li>
                            <li><strong>Primera IP de host:</strong> Dirección de red + 1</li>
                            <li><strong>Última IP de host:</strong> Dirección de red + ${calculation.subnetIncrement - 2}</li>
                            <li><strong>Dirección de broadcast:</strong> Dirección de red + ${calculation.subnetIncrement - 1}</li>
                        </ol>
                        <p><strong>💡 Ejemplo con Subred 1:</strong></p>
                        <ul>
                            <li>Red: ${this.ipToNumber(calculation.originalNetwork)} + (0 × ${calculation.subnetIncrement}) = ${calculation.subnets[0]?.network}</li>
                            <li>Primer host: ${calculation.subnets[0]?.firstHost}</li>
                            <li>Último host: ${calculation.subnets[0]?.lastHost}</li>
                            <li>Broadcast: ${calculation.subnets[0]?.broadcast}</li>
                        </ul>
                    </div>
                `
            },
            {
                title: '✅ Paso 7: Verificación y Resumen',
                content: `
                    <div class="step-explanation">
                        <p><strong>🎯 Verificación de resultados:</strong></p>
                        <ul>
                            <li><strong>✅ Subredes creadas:</strong> ${calculation.subnets.length} (necesitábamos ${calculation.subnetsNeeded})</li>
                            <li><strong>✅ Subredes posibles:</strong> 2^${calculation.bitsNeeded} = ${Math.pow(2, calculation.bitsNeeded)} (tenemos margen)</li>
                            <li><strong>✅ Hosts por subred:</strong> ${calculation.hostsPerSubnet} cada una</li>
                            <li><strong>✅ Total de hosts utilizables:</strong> ${calculation.subnetsNeeded} × ${calculation.hostsPerSubnet} = ${calculation.totalHosts}</li>
                        </ul>
                        <div class="efficiency-meter">
                            <p><strong>📊 Eficiencia del subnetting:</strong></p>
                            <p>Utilizamos ${calculation.subnetsNeeded} de ${Math.pow(2, calculation.bitsNeeded)} subredes posibles</p>
                            <p><strong>Eficiencia:</strong> ${((calculation.subnetsNeeded / Math.pow(2, calculation.bitsNeeded)) * 100).toFixed(1)}%</p>
                        </div>
                    </div>
                `
            }
        ];

        steps.forEach((step, index) => {
            setTimeout(() => {
                const stepElement = this.createStepElement(step, index + 1);
                container.appendChild(stepElement);
            }, index * this.animationDelay);
        });
    }

    getMaskBinary(cidr) {
        const mask = (0xFFFFFFFF << (32 - cidr)) >>> 0;
        let binary = mask.toString(2).padStart(32, '0');
        // Agregar puntos cada 8 bits para mejor legibilidad
        return binary.match(/.{8}/g).join('.');
    }

    createStepElement(step, number) {
        const stepDiv = document.createElement('div');
        stepDiv.className = 'step';
        stepDiv.style.animationDelay = '0s';
        
        stepDiv.innerHTML = `
            <div style="display: flex; align-items: flex-start;">
                <span class="step-number">${number}</span>
                <div style="flex: 1;">
                    <h3 class="step-title">${step.title}</h3>
                    <div class="step-content">${step.content}</div>
                </div>
            </div>
        `;
        
        return stepDiv;
    }

    displayVisualization(calculation) {
        const container = document.getElementById('network-visualization');
        container.innerHTML = `
            <h3 style="text-align: center; margin-bottom: 20px; color: var(--text-primary);">
                🌐 Red ${calculation.originalNetwork}/${calculation.originalMask} dividida en ${calculation.subnetsNeeded} subredes
            </h3>
            <div class="subnet-visual" id="subnet-blocks"></div>
        `;

        const subnetBlocks = document.getElementById('subnet-blocks');
        
        calculation.subnets.forEach((subnet, index) => {
            setTimeout(() => {
                const block = document.createElement('div');
                block.className = 'subnet-block';
                block.style.animationDelay = `${index * 0.1}s`;
                
                block.innerHTML = `
                    <h4>Subred ${subnet.id}</h4>
                    <div class="subnet-info">
                        <div><strong>Red:</strong> ${subnet.network}${subnet.mask}</div>
                        <div><strong>Hosts:</strong> ${subnet.hosts}</div>
                        <div><strong>Rango:</strong> ${subnet.firstHost} - ${subnet.lastHost}</div>
                    </div>
                `;
                
                subnetBlocks.appendChild(block);
            }, index * 150);
        });
    }

    displayResults(calculation) {
        const container = document.getElementById('results-table');
        
        let tableHTML = `
            <div style="margin-bottom: 20px;">
                <h3 style="color: var(--primary-color); margin-bottom: 10px;">📈 Resumen General</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
                    <div style="background: var(--bg-color); padding: 15px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 2rem; color: var(--success-color);">${calculation.subnets.length}</div>
                        <div style="color: var(--text-secondary);">Subredes Creadas</div>
                    </div>
                    <div style="background: var(--bg-color); padding: 15px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 2rem; color: var(--warning-color);">${calculation.hostsPerSubnet}</div>
                        <div style="color: var(--text-secondary);">Hosts por Subred</div>
                    </div>
                    <div style="background: var(--bg-color); padding: 15px; border-radius: 10px; text-align: center;">
                        <div style="font-size: 2rem; color: var(--accent-color);">/${calculation.newMask}</div>
                        <div style="color: var(--text-secondary);">Nueva Máscara</div>
                    </div>
                </div>
            </div>
            
            <table class="subnet-table">
                <thead>
                    <tr>
                        <th>Subred</th>
                        <th>Dirección de Red</th>
                        <th>Máscara</th>
                        <th>Primer Host</th>
                        <th>Último Host</th>
                        <th>Broadcast</th>
                        <th>Hosts Disponibles</th>
                    </tr>
                </thead>
                <tbody>
        `;

        calculation.subnets.forEach(subnet => {
            tableHTML += `
                <tr>
                    <td style="font-weight: 600; color: var(--primary-color);">Subred ${subnet.id}</td>
                    <td>${subnet.network}</td>
                    <td>${subnet.mask}</td>
                    <td>${subnet.firstHost}</td>
                    <td>${subnet.lastHost}</td>
                    <td>${subnet.broadcast}</td>
                    <td style="color: var(--success-color); font-weight: 600;">${subnet.hosts}</td>
                </tr>
            `;
        });

        tableHTML += `
                </tbody>
            </table>
        `;

        container.innerHTML = tableHTML;

        // Animar las filas de la tabla
        const rows = container.querySelectorAll('tbody tr');
        rows.forEach((row, index) => {
            row.style.opacity = '0';
            row.style.transform = 'translateY(20px)';
            setTimeout(() => {
                row.style.transition = 'all 0.3s ease';
                row.style.opacity = '1';
                row.style.transform = 'translateY(0)';
            }, index * 100);
        });
    }

    // Funciones auxiliares
    ipToNumber(ip) {
        return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet), 0) >>> 0;
    }

    numberToIP(num) {
        return [
            (num >>> 24) & 255,
            (num >>> 16) & 255,
            (num >>> 8) & 255,
            num & 255
        ].join('.');
    }

    cidrToDecimal(cidr) {
        const mask = (0xFFFFFFFF << (32 - cidr)) >>> 0;
        return this.numberToIP(mask);
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--error-color);
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            box-shadow: var(--shadow);
            z-index: 1000;
            animation: slideInRight 0.3s ease-out;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        setTimeout(() => {
            errorDiv.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => errorDiv.remove(), 300);
        }, 3000);
    }
}

// Inicializar la aplicación cuando se carga la página
document.addEventListener('DOMContentLoaded', () => {
    new SubnetCalculator();
    
    // Agregar estilos para las animaciones de error
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes slideOutRight {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
});

// Agregar funcionalidad de temas (bonus)
class ThemeManager {
    constructor() {
        this.createThemeToggle();
    }

    createThemeToggle() {
        const themeBtn = document.createElement('button');
        themeBtn.innerHTML = '🌙';
        themeBtn.style.cssText = `
            position: fixed;
            bottom: 100px;
            right: 30px;
            width: 50px;
            height: 50px;
            border-radius: 50%;
            background: var(--gradient-2);
            color: white;
            border: none;
            font-size: 1.2rem;
            cursor: pointer;
            box-shadow: var(--shadow);
            transition: all 0.3s ease;
            z-index: 100;
        `;
        
        themeBtn.addEventListener('click', this.toggleTheme);
        document.body.appendChild(themeBtn);
    }

    toggleTheme() {
        // Esta funcionalidad se puede expandir para cambiar entre temas claro/oscuro
        console.log('Cambio de tema - Funcionalidad futura');
    }
}

// Inicializar el gestor de temas
document.addEventListener('DOMContentLoaded', () => {
    new ThemeManager();
});